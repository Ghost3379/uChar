"""Unified Inference Engine for uChar.

Supports direct embedded GGUF execution via llama-cpp-python (with CUDA)
AND high-throughput OpenAI-compatible backends (llama-server, KoboldCpp, vLLM).
"""

from dataclasses import dataclass
from pathlib import Path
from typing import Generator, Any
import json
import os
import urllib.request
import urllib.error

from uchar.config import MODELS_DIR


@dataclass
class GenerationChunk:
    token: str
    is_finished: bool = False
    finish_reason: str | None = None


def _configure_windows_cuda_dlls() -> None:
    """Ensure CUDA, cuBLAS and ggml shared libraries are correctly pre-loaded on Windows."""
    if os.name != "nt":
        return

    import ctypes
    import site

    search_dirs = []
    try:
        search_dirs.extend(site.getsitepackages())
    except Exception:
        pass

    venv_site = Path(__file__).resolve().parent.parent.parent.parent / ".venv" / "Lib" / "site-packages"
    if venv_site.exists():
        search_dirs.append(str(venv_site))

    # Add NVIDIA CUDA & cuBLAS directories
    for base in search_dirs:
        for sub in ["nvidia/cuda_runtime/bin", "nvidia/cublas/bin", "nvidia/cuda_nvrtc/bin"]:
            dll_dir = Path(base) / sub
            if dll_dir.exists():
                try:
                    os.add_dll_directory(str(dll_dir))
                    os.environ["PATH"] = f"{dll_dir};{os.environ.get('PATH', '')}"
                except Exception:
                    pass

        # Also add llama_cpp/lib directory and pre-load ggml dependencies
        lib_dir = Path(base) / "llama_cpp" / "lib"
        if lib_dir.exists():
            try:
                os.add_dll_directory(str(lib_dir))
                for dll_name in ["ggml-base.dll", "ggml.dll", "ggml-cpu.dll", "ggml-cuda.dll"]:
                    dll_path = lib_dir / dll_name
                    if dll_path.exists():
                        try:
                            ctypes.CDLL(str(dll_path))
                        except Exception:
                            pass
            except Exception:
                pass


class InferenceEngine:
    """Manages model loading and token streaming on GPU."""

    def __init__(
        self,
        model_filename: str = "Llama-3.1-8B-Stheno-v3.4.Q4_K_M.gguf",
        backend_url: str | None = None,
        n_ctx: int = 8192,
        n_gpu_layers: int = -1,  # -1 = Offload 100% of layers to RTX 4070 VRAM
    ) -> None:
        self.model_path = MODELS_DIR / model_filename
        self.backend_url = backend_url or os.getenv("UCHAR_INFERENCE_URL", "http://127.0.0.1:8080/v1")
        self.n_ctx = n_ctx
        self.n_gpu_layers = n_gpu_layers
        self._embedded_model = None

    def _ensure_llama_server_running(self) -> bool:
        """Auto-start U:\\bin\\llama-server.exe on demand if it died or wasn't running."""
        import subprocess
        import time
        from pathlib import Path

        if self._is_server_available():
            return True

        llama_exe = Path("U:/bin/llama-server.exe")
        if not llama_exe.exists() or not self.model_path.exists():
            return False

        try:
            subprocess.Popen(
                [
                    str(llama_exe),
                    "-m", str(self.model_path),
                    "-c", str(self.n_ctx),
                    "-ngl", "99",
                    "--port", "8080",
                    "--host", "127.0.0.1",
                ],
                stdout=subprocess.DEVNULL,
                stderr=subprocess.DEVNULL,
            )
        except Exception:
            return False

        for _ in range(30):
            time.sleep(0.5)
            if self._is_server_available():
                return True
        return False

    def stream_generate(
        self,
        prompt_text: str,
        temperature: float = 0.85,
        top_p: float = 0.95,
        min_p: float = 0.05,
        max_tokens: int = 1024,
        stop: list[str] | None = None,
    ) -> Generator[GenerationChunk, None, None]:
        """Stream tokens using either an active server backend or embedded llama-cpp."""
        if stop is None:
            stop = ["<|eot_id|>", "<|end_of_text|>", "<|eom_id|>"]

        # 1. Try streaming from HTTP Server Backend (auto-starting llama-server if needed)
        if self._ensure_llama_server_running():
            yield from self._stream_http_server(
                prompt_text, temperature, top_p, min_p, max_tokens, stop
            )
            return

        # 2. Fall back to embedded llama-cpp
        yield from self._stream_embedded(
            prompt_text, temperature, top_p, min_p, max_tokens, stop
        )

    def _local_opener(self):
        return urllib.request.build_opener(urllib.request.ProxyHandler({}))

    def _is_server_available(self) -> bool:
        """Check if local inference server is responding (bypassing system/VPN proxies)."""
        try:
            req = urllib.request.Request(f"{self.backend_url}/models", method="GET")
            with self._local_opener().open(req, timeout=2.0) as res:
                return res.status == 200
        except Exception:
            return False

    def _stream_http_server(
        self,
        prompt_text: str,
        temperature: float,
        top_p: float,
        min_p: float,
        max_tokens: int,
        stop: list[str],
    ) -> Generator[GenerationChunk, None, None]:
        """Stream via standard Server-Sent Events (SSE) from OpenAI-compatible endpoint."""
        url = f"{self.backend_url}/completions"
        payload = {
            "prompt": prompt_text,
            "max_tokens": max_tokens,
            "temperature": temperature,
            "top_p": top_p,
            "min_p": min_p,
            "stop": stop,
            "stream": True,
        }

        req = urllib.request.Request(
            url,
            data=json.dumps(payload).encode("utf-8"),
            headers={"Content-Type": "application/json"},
            method="POST",
        )

        with self._local_opener().open(req, timeout=120.0) as response:
            for line in response:
                decoded = line.decode("utf-8").strip()
                if not decoded.startswith("data: "):
                    continue
                data_str = decoded[6:].strip()
                if data_str == "[DONE]":
                    yield GenerationChunk(token="", is_finished=True, finish_reason="stop")
                    break

                try:
                    data = json.loads(data_str)
                    choices = data.get("choices", [])
                    if choices:
                        token = choices[0].get("text", "")
                        finish_reason = choices[0].get("finish_reason")
                        is_finished = finish_reason is not None
                        yield GenerationChunk(token=token, is_finished=is_finished, finish_reason=finish_reason)
                except json.JSONDecodeError:
                    continue

    def _stream_embedded(
        self,
        prompt_text: str,
        temperature: float,
        top_p: float,
        min_p: float,
        max_tokens: int,
        stop: list[str],
    ) -> Generator[GenerationChunk, None, None]:
        """Stream using embedded llama-cpp-python in-process."""
        if not self.model_path.exists():
            raise FileNotFoundError(
                f"Model file not found at {self.model_path}. Please download weights into U:\\models first."
            )

        if self._embedded_model is None:
            _configure_windows_cuda_dlls()
            try:
                from llama_cpp import Llama
            except ImportError:
                raise RuntimeError(
                    "No inference backend detected! Either start a local server (e.g. llama-server) "
                    "or install llama-cpp-python: `uv pip install llama-cpp-python`."
                )

            print(f"Loading {self.model_path.name} into GPU VRAM (n_gpu_layers={self.n_gpu_layers})...")
            self._embedded_model = Llama(
                model_path=str(self.model_path),
                n_ctx=self.n_ctx,
                n_gpu_layers=self.n_gpu_layers,
                verbose=False,
            )

        response_stream = self._embedded_model(
            prompt=prompt_text,
            max_tokens=max_tokens,
            temperature=temperature,
            top_p=top_p,
            min_p=min_p,
            stop=stop,
            stream=True,
        )

        for chunk in response_stream:
            choices = chunk.get("choices", [])
            if choices:
                token = choices[0].get("text", "")
                finish = choices[0].get("finish_reason")
                yield GenerationChunk(token=token, is_finished=finish is not None, finish_reason=finish)

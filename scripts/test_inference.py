"""Test script for running GPU inference with Stheno-8B and 3-Tier memory context."""

import sys
import time
from pathlib import Path

# Add src to sys.path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "src"))

from uchar.memory.assembler import ContextAssembler
from uchar.inference.engine import InferenceEngine


def main() -> None:
    print("=" * 65)
    print("  uChar GPU Inference & Memory Pipeline Test")
    print("=" * 65)

    assembler = ContextAssembler()
    conv_id = "test_conv_judy_001"
    test_message = "Hey Judy, what's the latest gossip from Lizzie's? Anything crazy going down?"

    print(f"\n[1/3] Assembling 3-Tier memory context for '{conv_id}'...")
    ctx = assembler.assemble(conv_id, new_user_message=test_message)
    print(f"      -> Injected Tier 1 Anchors: {len(ctx.tier1_anchors)}")
    for a in ctx.tier1_anchors:
        print(f"         • {a}")
    print(f"      -> Prompt length: {len(ctx.prompt_text)} characters")

    print("\n[2/3] Initializing GPU Inference Engine (RTX 4070)...")
    engine = InferenceEngine(
        model_filename="Llama-3.1-8B-Stheno-v3.4.Q4_K_M.gguf",
        n_ctx=4096,
        n_gpu_layers=-1,  # Full GPU offload
    )

    print("\n[3/3] Streaming response from Judy Alvarez:\n")
    print("-" * 65)
    print(f"User: {test_message}")
    print("Judy: ", end="", flush=True)

    start_time = time.time()
    token_count = 0
    first_token_time = None

    try:
        for chunk in engine.stream_generate(ctx.prompt_text, max_tokens=256, temperature=0.85):
            if first_token_time is None and chunk.token:
                first_token_time = time.time()

            if chunk.token:
                sys.stdout.write(chunk.token)
                sys.stdout.flush()
                token_count += 1
    except KeyboardInterrupt:
        print("\n[Interrupted]")

    elapsed = time.time() - start_time
    ttft = (first_token_time - start_time) if first_token_time else 0
    tps = token_count / elapsed if elapsed > 0 else 0

    print("\n" + "-" * 65)
    print(f"Generation Stats:")
    print(f"  • Total Tokens: {token_count}")
    print(f"  • Time to First Token: {ttft:.2f}s")
    print(f"  • Total Elapsed: {elapsed:.2f}s")
    print(f"  • Speed: {tps:.1f} tokens/second")
    print("=" * 65)


if __name__ == "__main__":
    main()

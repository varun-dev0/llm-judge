#!/usr/bin/env python3
"""Generate the sample Excel template for LLM Judge test cases."""

import sys
import os

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from backend.excel_parser import generate_template


def main():
    output_path = os.path.join(
        os.path.dirname(os.path.dirname(os.path.abspath(__file__))),
        "templates",
        "llm_judge_template.xlsx",
    )
    os.makedirs(os.path.dirname(output_path), exist_ok=True)

    template_bytes = generate_template()
    with open(output_path, "wb") as f:
        f.write(template_bytes)

    print(f"Template generated: {output_path}")
    print(f"Size: {len(template_bytes) / 1024:.1f} KB")


if __name__ == "__main__":
    main()

from __future__ import annotations

import json

from app.discovery.worker import run_ingestion


def main() -> None:
    result = run_ingestion()
    print(json.dumps(result, sort_keys=True))
    if result["status"] == "failed":
        raise SystemExit(1)


if __name__ == "__main__":
    main()

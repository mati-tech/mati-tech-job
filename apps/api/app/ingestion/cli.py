import asyncio, os, sys
from app.ingestion.repository import SupabaseJobRepository
from app.ingestion.service import run_ingestion
async def main()->int:
    url=os.getenv("SUPABASE_URL",""); key=os.getenv("SUPABASE_SERVICE_ROLE_KEY","")
    if not url or not key:
        print("SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be set in the server environment.",file=sys.stderr); return 2
    repository=SupabaseJobRepository(url,key)
    try:
        summary=await run_ingestion(repository); print(summary.model_dump_json()); return 1 if summary.sources_failed else 0
    finally: await repository.close()
if __name__=="__main__": raise SystemExit(asyncio.run(main()))

from app.ingestion.connectors import connector_for
from app.ingestion.models import IngestionSummary
from app.ingestion.repository import SupabaseJobRepository
async def run_ingestion(repository:SupabaseJobRepository)->IngestionSummary:
    sources=await repository.load_enabled_sources(); succeeded=failed=received=upserted=0
    for source in sources:
        connector=None
        try:
            connector=connector_for(source); jobs=await connector.fetch(source); saved=await repository.upsert_jobs(source.id,jobs)
            await repository.update_source_status(source.id,"success"); succeeded+=1; received+=len(jobs); upserted+=saved
        except Exception as exc:
            failed+=1
            try: await repository.update_source_status(source.id,"failed",type(exc).__name__)
            except Exception: pass
        finally:
            if connector is not None: await connector.close()
    return IngestionSummary(sources_seen=len(sources),sources_succeeded=succeeded,sources_failed=failed,jobs_received=received,jobs_upserted=upserted)

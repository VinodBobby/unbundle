from app.services.analysis import create_mock_analysis


async def run_inference(session_id: str) -> dict:
    return create_mock_analysis(session_id)

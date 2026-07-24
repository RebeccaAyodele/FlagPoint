import logging
import uuid
from typing import Optional, Dict, Any

import httpx

from app.config import HOLON_API_URL, HOLON_KEY, DTP_KEY

logger = logging.getLogger("flagpoint.holon_client")

REQUEST_TIMEOUT = 3.0


class HolonClient:
    def create_twin(self, personalisation_profile: Dict[str, Any]) -> str:
        return f"twin_{uuid.uuid4().hex[:10]}"

    def normalize_symptom(self, symptom_text: str) -> Optional[Dict[str, str]]:
        symptom_lower = symptom_text.lower()

        # If real HOLON credentials are present, attempt API search
        if HOLON_KEY and HOLON_API_URL:
            try:
                headers = {"Authorization": f"Bearer {HOLON_KEY}"}
                
                response = httpx.get(
                    f"{HOLON_API_URL.rstrip('/')}/concepts",
                    params={"q": symptom_text, "domain": "condition", "page": 1, "pageSize": 5},
                    headers=headers,
                    timeout=REQUEST_TIMEOUT,
                )
                if response.status_code == 200:
                    data = response.json()
                    hits = data.get("hits", []) if isinstance(data, dict) else data
                    if hits and isinstance(hits, list):
                        top_match = hits[0]
                        concept_id = top_match.get("conceptId")
                        concept_name = top_match.get("conceptName")
                        if concept_id is not None and concept_name:
                            return {"id": str(concept_id), "name": concept_name}
                elif response.status_code == 429:
                    logger.warning("[HolonClient] HOLON rate limit hit, falling back to rule-based normalizer")
                else:
                    logger.warning(
                        "[HolonClient] normalize_symptom got status %s, body=%s, falling back",
                        response.status_code, response.text[:500],
                    )
            except Exception as e:
                logger.warning(
                    "[HolonClient] normalize_symptom API call failed (%s), "
                    "falling back to rule-based normalizer", e
                )

        # Fallback intelligent clinical concept normalizer for hackathon demo consistency
        if any(term in symptom_lower for term in ["fever", "diarrhea", "stool", "cramps", "loose", "watery"]):
            return {
                "id": "concept_456",
                "name": "Diarrheal disease with fever"
            }
        elif "headache" in symptom_lower or "migraine" in symptom_lower:
            return {
                "id": "concept_101",
                "name": "Acute headache syndrome"
            }
        elif any(term in symptom_lower for term in ["cough", "chest", "sore throat", "runny nose"]):
            return {
                "id": "concept_202",
                "name": "Upper respiratory tract infection"
            }
        elif "rash" in symptom_lower or "lesion" in symptom_lower:
            return {
                "id": "concept_303",
                "name": "Acute febrile rash"
            }
        
        # Unmatched symptom returns None (per FR-4 / PRD §11)
        return None

    def post_twin_event(
        self,
        twin_id: str,
        concept_id: Optional[str],
        symptom_text: str,
        temperature_c: Optional[float],
        heart_rate_bpm: Optional[float],
        timestamp: str,
    ) -> str:
        """
        Would create a twin event on the Ontomorph platform via
        POST /twins/{id}/events/ (FR-5), but that endpoint requires
        DTP_KEY, which isn't available here -- only HOLON_KEY is
        configured. So this just generates a local event_id for now; all
        parameters are kept so the real call can be wired back in later
        without changing any caller (see routers/encounters.py).
        """
        return f"evt_{uuid.uuid4().hex[:12]}"


holon_client = HolonClient()
import re
from typing import Any, Dict, List, Tuple


def extract_text_from_upload(file_bytes: bytes, filename: str) -> str:
    """Extract readable text from uploaded report bytes with safe fallbacks."""
    lower = (filename or "").lower()
    if lower.endswith((".txt", ".csv", ".md", ".json")):
        return file_bytes.decode("utf-8", errors="ignore").strip()

    if lower.endswith(".pdf"):
        try:
            import io
            from pypdf import PdfReader  # type: ignore

            reader = PdfReader(io.BytesIO(file_bytes))
            pages = [p.extract_text() or "" for p in reader.pages]
            joined = "\n".join(pages).strip()
            if joined:
                return joined
        except Exception:
            pass
        # Fallback: pull printable ASCII runs if PDF is uncompressed text
        ascii_runs = re.findall(rb"[A-Za-z0-9:/.,%()\- ]{6,}", file_bytes)
        if ascii_runs:
            return "\n".join(r.decode("ascii", errors="ignore") for r in ascii_runs[:40]).strip()
        return ""

    # Image or unknown binary: return empty so mother can enter/verify values
    return ""


def _evaluate_metric(key: str, label: str, value_str: str, unit: str) -> Dict[str, Any]:
    """Evaluate a single extracted lab metric and return plain-language explanation + status."""
    status = "normal"
    ref_range = ""
    explanation = ""

    if key == "hemoglobin":
        ref_range = "11.0 – 15.0 g/dL"
        try:
            val = float(value_str)
            if val < 8.0:
                status = "urgent"
                explanation = (
                    f"Hemoglobin is {val} g/dL, which is significantly below the typical pregnancy range. "
                    "Please contact your obstetrician promptly to discuss iron therapy or further evaluation."
                )
            elif val < 11.0:
                status = "attention"
                explanation = (
                    f"Hemoglobin is {val} g/dL, slightly below the usual pregnancy target (11.0+ g/dL). "
                    "Mild anemia is common in pregnancy and often managed with iron-rich foods and supplements."
                )
            else:
                explanation = (
                    f"Hemoglobin is {val} g/dL, which is within a healthy pregnancy range for carrying oxygen to you and baby."
                )
        except ValueError:
            explanation = "Hemoglobin value recorded; please confirm the numeric reading with your report."

    elif key == "fasting_glucose":
        ref_range = "< 92 mg/dL"
        try:
            val = float(value_str)
            if val >= 126:
                status = "urgent"
                explanation = (
                    f"Fasting blood glucose is {val} mg/dL, which is notably elevated. "
                    "Please reach out to your doctor promptly for guidance on gestational blood sugar care."
                )
            elif val >= 92:
                status = "attention"
                explanation = (
                    f"Fasting blood glucose is {val} mg/dL (slightly above 92 mg/dL). "
                    "Your care team may suggest a follow-up glucose test or gentle meal adjustments."
                )
            else:
                explanation = f"Fasting blood glucose is {val} mg/dL, which is within the expected range."
        except ValueError:
            explanation = "Blood glucose value recorded; please verify the number."

    elif key == "platelets":
        ref_range = "150 – 450 x10³/µL"
        try:
            val = float(value_str)
            if val < 100:
                status = "urgent"
                explanation = (
                    f"Platelet count is {val}, which is below 100 and needs prompt review by your obstetrician."
                )
            elif val < 150:
                status = "attention"
                explanation = (
                    f"Platelet count is {val}, mildly below 150. Mild gestational thrombocytopenia can happen, "
                    "so mention this at your next visit."
                )
            else:
                explanation = f"Platelet count is {val}, within the healthy range for normal blood clotting."
        except ValueError:
            explanation = "Platelet value recorded; please verify the number."

    elif key == "tsh":
        ref_range = "0.1 – 3.0 mIU/L"
        try:
            val = float(value_str)
            if val > 4.0:
                status = "attention"
                explanation = (
                    f"TSH is {val} mIU/L, slightly above typical pregnancy targets. "
                    "Thyroid balance supports baby's brain development—share this with your doctor."
                )
            else:
                explanation = f"TSH is {val} mIU/L, which looks reassuring for pregnancy thyroid balance."
        except ValueError:
            explanation = "TSH value recorded; please verify the number."

    elif key == "blood_pressure":
        ref_range = "< 120/80 mmHg"
        parts = value_str.split("/")
        if len(parts) == 2:
            try:
                sys_v = int(parts[0].strip())
                dia_v = int(parts[1].strip())
                if sys_v >= 140 or dia_v >= 90:
                    status = "urgent"
                    explanation = (
                        f"Blood pressure is {sys_v}/{dia_v} mmHg, which is elevated (140/90 or higher). "
                        "Please contact your obstetrician or maternity unit promptly, especially if you have a headache or swelling."
                    )
                elif sys_v >= 130 or dia_v >= 85:
                    status = "attention"
                    explanation = (
                        f"Blood pressure is {sys_v}/{dia_v} mmHg, mildly above optimal. "
                        "Keep track of your readings and share them with your doctor."
                    )
                else:
                    explanation = f"Blood pressure is {sys_v}/{dia_v} mmHg, which is in a healthy range."
            except ValueError:
                explanation = "Blood pressure recorded; please verify the systolic/diastolic numbers."
        else:
            explanation = "Blood pressure recorded; please verify in format 120/80."

    else:
        explanation = f"{label}: {value_str} {unit}".strip()

    return {
        "key": key,
        "label": label,
        "value": value_str,
        "unit": unit,
        "reference_range": ref_range,
        "status": status,
        "explanation": explanation,
    }


def parse_metrics_from_text(raw_text: str) -> List[Dict[str, Any]]:
    """Extract common pregnancy lab metrics from report text."""
    if not raw_text:
        return []

    metrics: List[Dict[str, Any]] = []

    hb = re.search(r"(?:hemoglobin|haemoglobin|\bhb\b)\s*[:=\-]?\s*(\d{1,2}(?:\.\d{1,2})?)", raw_text, re.I)
    if hb:
        metrics.append(_evaluate_metric("hemoglobin", "Hemoglobin (Hb)", hb.group(1), "g/dL"))

    fbs = re.search(r"(?:fasting\s*(?:blood\s*)?(?:glucose|sugar)|\bfbs\b)\s*[:=\-]?\s*(\d{2,3}(?:\.\d{1,2})?)", raw_text, re.I)
    if fbs:
        metrics.append(_evaluate_metric("fasting_glucose", "Fasting Blood Glucose", fbs.group(1), "mg/dL"))

    plt = re.search(r"(?:platelet(?:s|\s*count)?)\s*[:=\-]?\s*(\d{2,3}(?:\.\d{1,2})?)", raw_text, re.I)
    if plt:
        metrics.append(_evaluate_metric("platelets", "Platelet Count", plt.group(1), "x10³/µL"))

    tsh = re.search(r"(?:\btsh\b|thyroid\s*stimulating)\s*[:=\-]?\s*(\d{1,2}(?:\.\d{1,2})?)", raw_text, re.I)
    if tsh:
        metrics.append(_evaluate_metric("tsh", "Thyroid Stimulating Hormone (TSH)", tsh.group(1), "mIU/L"))

    bp = re.search(r"(?:blood\s*pressure|\bbp\b)\s*[:=\-]?\s*(\d{2,3}\s*/\s*\d{2,3})", raw_text, re.I)
    if bp:
        cleaned = bp.group(1).replace(" ", "")
        metrics.append(_evaluate_metric("blood_pressure", "Blood Pressure", cleaned, "mmHg"))

    return metrics


def evaluate_metrics_and_safety(
    metrics: List[Dict[str, Any]],
) -> Tuple[List[Dict[str, Any]], str, str, List[str]]:
    """Re-evaluate metrics, determine safety escalation level, summary, and doctor questions."""
    evaluated = [
        _evaluate_metric(
            m["key"],
            m.get("label") or m["key"],
            str(m["value"]).strip(),
            m.get("unit") or "",
        )
        for m in metrics
    ]

    statuses = {m["status"] for m in evaluated}
    if "urgent" in statuses:
        safety_level = "urgent_consult"
        summary = (
            "One or more values in this report are outside the usual range and warrant prompt review "
            "by your obstetrician or maternity care team. Please verify the numbers below and contact your doctor."
        )
    elif "attention" in statuses:
        safety_level = "review_soon"
        summary = (
            "Most values look reassuring, with a few readings that are mildly outside typical pregnancy targets. "
            "Verify the numbers below and discuss them at your upcoming prenatal appointment."
        )
    elif evaluated:
        safety_level = "normal"
        summary = (
            "All detected values fall within typical pregnancy reference ranges. "
            "Please confirm the extracted numbers match your printed report and share with your doctor as usual."
        )
    else:
        safety_level = "normal"
        summary = (
            "Your report is saved securely. No standard lab numbers were auto-detected—you can add or verify key values manually below."
        )

    questions: List[str] = []
    for m in evaluated:
        if m["status"] in ("urgent", "attention"):
            questions.append(
                f"My {m['label']} is {m['value']} {m['unit']}. What steps or follow-up do you recommend for my current week?"
            )
    if not questions:
        questions = [
            "Are all of these values on track for my current trimester?",
            "Should I continue my current prenatal supplements as prescribed?",
        ]

    return evaluated, safety_level, summary, questions

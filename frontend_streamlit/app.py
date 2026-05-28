"""
Frontend Streamlit para Sistema de Estimación de Proyectos
Versión Corporativa 2.0 - Diseño profesional sin emojis
"""

import io
import json
import os
import re
import unicodedata
from typing import Any, Dict, List, Optional

import pandas as pd
import requests
import streamlit as st
from dotenv import load_dotenv

# Cargar variables de entorno
load_dotenv()

# ============================================================================
# CONFIGURACIÓN
# ============================================================================

DEFAULT_BACKEND_URL = os.getenv(
    "BACKEND_URL",
    "https://func-est-proy-mvm-pdn-eastus-002.azurewebsites.net/api",
)
DEFAULT_ESTIMATE_ENDPOINT = os.getenv("ESTIMATE_ENDPOINT", "/poc/estimate")
DEFAULT_TIMEOUT = int(os.getenv("REQUEST_TIMEOUT", "300"))
DEFAULT_FUNCTION_KEY = os.getenv(
    "AZURE_FUNCTION_KEY",
    "",
)
BACKEND_MODE_LOCAL = "Local FastAPI"
BACKEND_MODE_AZURE = "Azure Function"
DEFAULT_LOCAL_BACKEND_URL = os.getenv("LOCAL_BACKEND_URL", "http://localhost:8000")
DEFAULT_AZURE_BACKEND_URL = os.getenv("AZURE_BACKEND_URL", DEFAULT_BACKEND_URL)
MODEL_FAST_CHAT = "gpt-5.2-chat"
MODEL_PRO = "gpt-5-pro"
MODEL_CLAUDE_SONNET = "claude-sonnet-4"
EXECUTION_ASYNC = "Asíncrono (recomendado)"
EXECUTION_SYNC = "Síncrono"

# Credenciales de login (hardcoded como solicitado)
ADMIN_USERNAME = "admin"
ADMIN_PASSWORD = "admin"

EXAMPLE_BODY = {
    "estimation_id": "EST-ML-2026",
    "project_name": "Despliegue productivo de modelo ML para predicción de fallas",
    "client_name": "Cliente Ejemplo",
    "sector": "tecnologia",
    "business_drivers": [
        "Optimizar la priorización de intervenciones",
        "Reducir costos de mantenimiento",
        "Mejorar la planificación de inversiones"
    ],
    "technical_drivers": [
        "Migrar experimentación a producción",
        "Automatizar pipelines de entrenamiento",
        "Integrar con Data Lake corporativo"
    ],
    "constraints": [
        "Cumplir estándares corporativos",
        "Integración con sistemas existentes",
        "Documentación técnica obligatoria"
    ],
    "requirements_summary": "Se requiere implementar un sistema de machine learning en producción con capacidad de reentrenamiento automático y integración con sistemas corporativos.",
    "existing_systems": [
        "Data Lake corporativo",
        "Notebooks experimentales"
    ],
    "expected_scale": "Procesamiento de datos corporativos con ejecución periódica"
}


BUSINESS_CONTEXT_FIELDS = [
    "Cliente",
    "Unidad/Área de Negocio/Área Solicitante",
    "Patrocinador de Negocio/Responsable Estratégico",
    "Área Impactada",
    "Objetivo del Proyecto",
    "Tipo de Iniciativa",
    "Tipo de Necesidad",
    "Prioridad",
    "Horizonte",
]

BUSINESS_CONTEXT_KEY_MAP = {
    "Cliente": "client_name",
    "Unidad/Área de Negocio/Área Solicitante": "business_area",
    "Patrocinador de Negocio/Responsable Estratégico": "strategic_manager",
    "Área Impactada": "impacted_area",
    "Objetivo del Proyecto": "project_objective",
    "Tipo de Iniciativa": "initiative_type",
    "Tipo de Necesidad": "need_type",
    "Prioridad": "priority",
    "Horizonte": "horizon",
}

ALLOWED_PRIORITIES = {"ALTA", "MEDIA", "BAJA"}
ALLOWED_NEED_TYPES = {
    "EFICIENCIA",
    "CRECIMIENTO",
    "INNOVACIÓN",
    "CUMPLIMIENTO",
}
ALLOWED_INITIATIVE_TYPES = {
    "TRANSFORMACIÓN DIGITAL",
    "AUTOMATIZACIÓN",
    "ANALÍTICA",
    "INTEGRACIÓN IA",
    "DESARROLLO WEB",
    "DESARROLLO TRANSACCIONAL",
    "DESARROLLO MÓVIL",
    "PRODUCTO",
    "OTRO",
}
ALLOWED_IMPACTED_AREAS = {
    "OPERACIONES",
    "FINANCIERO",
    "COMERCIAL",
    "TALENTO HUMANO",
    "LEGAL",
    "GENERACIÓN DE ENERGÍA",
    "TRANSPORTE DE ENERGÍA",
    "COMERCIALIZACIÓN DE ENERGÍA",
    "DISTRIBUCIÓN DE ENERGÍA",
    "FACTURACIÓN",
    "UTILITIES",
}
ALLOWED_HORIZONS = {
    "DEFENDER EL NEGOCIO",
    "RENTABILIZAR EL NEGOCIO",
    "REINVENTAR EL NEGOCIO",
}

BACKEND_PRIORITY_CANONICAL = {
    "ALTA": "Alta",
    "MEDIA": "Media",
    "BAJA": "Baja",
}
BACKEND_HORIZON_CANONICAL = {
    "DEFENDER EL NEGOCIO": "Defender El negocio",
    "RENTABILIZAR EL NEGOCIO": "Rentabilizar el negocio",
    "REINVENTAR EL NEGOCIO": "Reinventar el negocio",
}

DEFAULT_BUSINESS_CONTEXT = {
    "client_name": "Cliente Ejemplo",
    "business_area": "UNIDAD DE ANALÍTICA",
    "strategic_manager": "DIRECTOR DE TRANSFORMACIÓN",
    "impacted_area": "OPERACIONES",
    "project_objective": "REDUCIR COSTOS Y MEJORAR TIEMPOS DE RESPUESTA",
    "initiative_type": "TRANSFORMACIÓN DIGITAL",
    "need_type": "EFICIENCIA",
    "priority": "ALTA",
    "horizon": "RENTABILIZAR EL NEGOCIO",
}

if "general_info" not in EXAMPLE_BODY:
    EXAMPLE_BODY["general_info"] = dict(DEFAULT_BUSINESS_CONTEXT)


# ============================================================================
# ESTILOS CORPORATIVOS
# ============================================================================

def apply_corporate_styles():
    """Aplica estilos CSS corporativos."""
    st.markdown("""
    <style>
    /* Paleta corporativa */
    :root {
        --primary-color: #1E3A8A;
        --secondary-color: #3B82F6;
        --accent-color: #60A5FA;
        --success-color: #10B981;
        --warning-color: #F59E0B;
        --error-color: #EF4444;
        --bg-color: #F9FAFB;
        --card-bg: #FFFFFF;
        --text-primary: #1F2937;
        --text-secondary: #6B7280;
    }
    
    /* Remover estilos streamlit por defecto */
    #MainMenu {visibility: hidden;}
    footer {visibility: hidden;}
    
    /* Headers corporativos */
    h1, h2, h3 {
        color: var(--primary-color) !important;
        font-weight: 600 !important;
    }
    
    /* Botones */
    .stButton > button {
        background-color: var(--primary-color);
        color: white;
        border: none;
        border-radius: 4px;
        padding: 0.5rem 1rem;
        font-weight: 500;
        transition: background-color 0.3s;
    }
    
    .stButton > button:hover {
        background-color: var(--secondary-color);
    }
    
    /* Cards */
    .css-1r6slb0 {
        background-color: var(--card-bg);
        border: 1px solid #E5E7EB;
        border-radius: 8px;
        padding: 1rem;
    }
    
    /* Metrics */
    [data-testid="stMetricValue"] {
        color: var(--primary-color);
        font-weight: 600;
    }
    
    /* Tabs */
    .stTabs [data-baseweb="tab-list"] {
        gap: 8px;
        background-color: var(--bg-color);
        padding: 0.5rem;
        border-radius: 8px;
    }
    
    .stTabs [data-baseweb="tab"] {
        background-color: white;
        border-radius: 4px;
        color: var(--text-primary);
        font-weight: 500;
        padding: 0.5rem 1rem;
    }
    
    .stTabs [aria-selected="true"] {
        background-color: var(--primary-color);
        color: white;
    }
    
    /* Success/Warning/Error boxes */
    .stSuccess {
        background-color: #ECFDF5;
        border-left: 4px solid var(--success-color);
    }
    
    .stWarning {
        background-color: #FEF3C7;
        border-left: 4px solid var(--warning-color);
    }
    
    .stError {
        background-color: #FEE2E2;
        border-left: 4px solid var(--error-color);
    }
    
    /* Dataframes */
    .dataframe {
        border: 1px solid #E5E7EB !important;
        border-radius: 8px;
    }
    
    /* Sidebar */
    [data-testid="stSidebar"] {
        background-color: var(--bg-color);
        border-right: 1px solid #E5E7EB;
    }
    </style>
    """, unsafe_allow_html=True)


# ============================================================================
# FUNCIONES DE AUTENTICACIÓN
# ============================================================================

def check_login(username: str, password: str) -> bool:
    """Verifica credenciales de login."""
    return username == ADMIN_USERNAME and password == ADMIN_PASSWORD


def show_login_page():
    """Muestra página de login corporativa."""
    apply_corporate_styles()
    
    # Centrar el formulario
    col1, col2, col3 = st.columns([1, 2, 1])
    
    with col2:
        st.markdown("<br><br>", unsafe_allow_html=True)
        
        # Logo o título
        st.markdown("""
        <div style='text-align: center; padding: 2rem 0;'>
            <h1 style='color: #1E3A8A; margin-bottom: 0.5rem;'>SISTEMA DE ESTIMACIÓN</h1>
            <p style='color: #6B7280; font-size: 1.1rem;'>PLATAFORMA MULTI-AGENTE DE ESTIMACIÓN DE PROYECTOS</p>
        </div>
        """, unsafe_allow_html=True)
        
        # Formulario de login
        with st.container():
            st.markdown("""
            <div style='background-color: white; padding: 2rem; border-radius: 8px; 
                        box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1);'>
            """, unsafe_allow_html=True)
            
            st.markdown("### INICIAR SESIÓN")
            
            username = st.text_input(
                "USUARIO",
                placeholder="Ingrese su usuario",
                key="login_username"
            )
            
            password = st.text_input(
                "CONTRASEÑA",
                type="password",
                placeholder="Ingrese su contraseña",
                key="login_password"
            )
            
            st.markdown("<br>", unsafe_allow_html=True)
            
            col_btn1, col_btn2, col_btn3 = st.columns([1, 2, 1])
            with col_btn2:
                login_button = st.button(
                    "INGRESAR",
                    use_container_width=True,
                    type="primary"
                )
            
            st.markdown("</div>", unsafe_allow_html=True)
            
            if login_button:
                if check_login(username, password):
                    st.session_state["authenticated"] = True
                    st.session_state["username"] = username
                    st.rerun()
                else:
                    st.error("USUARIO O CONTRASEÑA INCORRECTOS")
        
        # Footer
        st.markdown("""
        <div style='text-align: center; margin-top: 3rem; color: #9CA3AF; font-size: 0.875rem;'>
            <p>SISTEMA DE ESTIMACIÓN DE PROYECTOS V2.0</p>
            <p>DESARROLLADO CON STREAMLIT + FASTAPI + AZURE OPENAI</p>
        </div>
        """, unsafe_allow_html=True)


# ============================================================================
# FUNCIONES AUXILIARES
# ============================================================================

def get_backend_mode_defaults(mode: str) -> tuple[str, str, str]:
    """Retorna URL/endpoint/key por tipo de backend."""
    if mode == BACKEND_MODE_AZURE:
        return DEFAULT_AZURE_BACKEND_URL, DEFAULT_ESTIMATE_ENDPOINT, DEFAULT_FUNCTION_KEY
    return DEFAULT_LOCAL_BACKEND_URL, DEFAULT_ESTIMATE_ENDPOINT, ""


def normalize_backend_base_url(backend_url: str, mode: str) -> str:
    """
    Normaliza la base URL según modo:
    - Azure Function: asegura sufijo /api
    - Local FastAPI: elimina sufijo /api accidental
    """
    base_url = backend_url.strip().rstrip("/")
    if mode == BACKEND_MODE_AZURE:
        if not base_url.endswith("/api"):
            base_url = f"{base_url}/api"
        return base_url
    if base_url.endswith("/api"):
        return base_url[:-4]
    return base_url


def normalize_endpoint_path(endpoint: str) -> str:
    endpoint_path = endpoint.strip()
    if not endpoint_path.startswith("/"):
        endpoint_path = f"/{endpoint_path}"
    return endpoint_path


def async_estimate_endpoint(endpoint: str) -> str:
    endpoint_path = normalize_endpoint_path(endpoint)
    if endpoint_path.endswith("/async"):
        return endpoint_path
    return f"{endpoint_path}/async"


def build_backend_url(backend_url: str, endpoint: str, backend_mode: str) -> str:
    return f"{normalize_backend_base_url(backend_url, backend_mode)}{normalize_endpoint_path(endpoint)}"


def build_status_url(backend_url: str, status_url: str, backend_mode: str) -> str:
    base_url = normalize_backend_base_url(backend_url, backend_mode)
    status_path = normalize_endpoint_path(status_url)
    if backend_mode == BACKEND_MODE_AZURE and base_url.endswith("/api") and status_path.startswith("/api/"):
        status_path = status_path[4:]
    return f"{base_url}{status_path}"


def auth_headers_and_params(function_key: str, *, json_content: bool = False) -> tuple[dict, dict]:
    headers = {"Content-Type": "application/json"} if json_content else {}
    params = {}
    if function_key:
        clean_key = function_key.strip()
        headers["x-functions-key"] = clean_key
        params["code"] = clean_key
    return headers, params


def check_backend_health(
    backend_url: str,
    timeout: int = 5,
    function_key: str = "",
    backend_mode: str = BACKEND_MODE_AZURE,
) -> tuple[bool, str]:
    """Verifica si el backend está disponible."""
    try:
        base_url = normalize_backend_base_url(backend_url, backend_mode)
        health_url = f"{base_url}/poc/health"
        headers = {}
        params = {}
        if function_key:
            clean_key = function_key.strip()
            headers["x-functions-key"] = clean_key
            # Compatibilidad: algunos gateways aceptan mejor query param.
            params["code"] = clean_key
        response = requests.get(health_url, headers=headers, params=params, timeout=timeout)
        if response.status_code == 200:
            data = response.json()
            return True, f"Backend disponible: {data.get('service', 'unknown')} v{data.get('version', 'unknown')}"
        elif response.status_code in (401, 403):
            return False, (
                "Backend accesible, pero la FUNCTION KEY es inválida o faltante. "
                "Configura una key válida en el sidebar."
            )
        else:
            return False, f"Backend respondió con status {response.status_code}"
    except requests.exceptions.ConnectionError as e:
        return False, f"No se pudo conectar al backend en {backend_url}: {e}"
    except requests.exceptions.Timeout:
        return False, "Timeout al conectar con el backend"
    except Exception as e:
        return False, f"Error: {str(e)}"


def execute_estimation(
    backend_url: str,
    endpoint: str,
    body: dict,
    timeout: int,
    function_key: str = "",
    backend_mode: str = BACKEND_MODE_AZURE,
) -> tuple[bool, Optional[dict], str]:
    """Ejecuta el POST al endpoint de estimación."""
    try:
        full_url = build_backend_url(backend_url, endpoint, backend_mode)
        headers, params = auth_headers_and_params(function_key, json_content=True)

        response = requests.post(
            full_url,
            json=body,
            headers=headers,
            params=params,
            timeout=timeout if timeout > 0 else None
        )
        
        if response.status_code == 200:
            return True, response.json(), "Estimación completada exitosamente"
        elif response.status_code == 202:
            return True, response.json(), "Estimación encolada exitosamente"
        elif response.status_code == 422:
            error_detail = response.json().get("detail", "Validation error")
            return False, None, f"Error de validación (422): {error_detail}"
        elif response.status_code == 500:
            error_detail = response.json().get("detail", "Internal server error")
            return False, None, f"Error interno del servidor (500): {error_detail}"
        elif response.status_code in (401, 403):
            return False, None, "Autenticación inválida: revisa la FUNCTION KEY."
        else:
            return False, None, f"Error {response.status_code}: {response.text[:200]}"
            
    except requests.exceptions.Timeout:
        return False, None, f"Timeout después de {timeout} segundos. El modelo puede estar procesando; intenta aumentar el timeout."
    except requests.exceptions.ConnectionError as e:
        return False, None, f"No se pudo conectar al backend en {backend_url}: {e}"
    except Exception as e:
        return False, None, f"Error inesperado: {str(e)}"


def execute_estimation_with_files(
    backend_url: str,
    endpoint: str,
    body: dict,
    uploaded_files: List[Any],
    timeout: int,
    function_key: str = "",
    backend_mode: str = BACKEND_MODE_AZURE,
) -> tuple[bool, Optional[dict], str]:
    """
    POST multipart: campo formulario ``payload`` (JSON) y uno o más ``files``.
    Misma semántica de respuesta que ``execute_estimation``.
    """
    try:
        full_url = build_backend_url(backend_url, endpoint, backend_mode)
        payload = json.dumps(body, ensure_ascii=False)
        data = {"payload": payload}
        files_arg: list[tuple[str, tuple[str, bytes, str]]] = []
        for uf in uploaded_files:
            content = uf.getvalue()
            mime = getattr(uf, "type", None) or "application/octet-stream"
            name = getattr(uf, "name", None) or "documento"
            files_arg.append(("files", (name, content, mime)))

        headers, params = auth_headers_and_params(function_key)

        response = requests.post(
            full_url,
            data=data,
            files=files_arg,
            headers=headers,
            params=params,
            timeout=timeout if timeout > 0 else None,
        )

        if response.status_code == 200:
            return True, response.json(), "Estimación completada exitosamente"
        if response.status_code == 202:
            return True, response.json(), "Estimación encolada exitosamente"
        if response.status_code == 422:
            error_detail = response.json().get("detail", "Validation error")
            return False, None, f"Error de validación (422): {error_detail}"
        if response.status_code == 500:
            error_detail = response.json().get("detail", "Internal server error")
            return False, None, f"Error interno del servidor (500): {error_detail}"
        if response.status_code in (401, 403):
            return False, None, "Autenticación inválida: revisa la FUNCTION KEY."
        return False, None, f"Error {response.status_code}: {response.text[:200]}"

    except requests.exceptions.Timeout:
        return False, None, (
            f"Timeout después de {timeout} segundos. El modelo puede estar procesando; "
            "intenta aumentar el timeout."
        )
    except requests.exceptions.ConnectionError as e:
        return False, None, f"No se pudo conectar al backend en {backend_url}: {e}"
    except Exception as e:
        return False, None, f"Error inesperado: {str(e)}"


def start_async_estimation(
    backend_url: str,
    endpoint: str,
    body: dict,
    uploaded_files: List[Any],
    timeout: int,
    function_key: str = "",
    backend_mode: str = BACKEND_MODE_AZURE,
) -> tuple[bool, Optional[dict], str]:
    """Encola una estimación en /async y devuelve el contrato del job."""
    async_endpoint = async_estimate_endpoint(endpoint)
    if uploaded_files:
        return execute_estimation_with_files(
            backend_url=backend_url,
            endpoint=async_endpoint,
            body=body,
            uploaded_files=uploaded_files,
            timeout=timeout,
            function_key=function_key,
            backend_mode=backend_mode,
        )
    return execute_estimation(
        backend_url=backend_url,
        endpoint=async_endpoint,
        body=body,
        timeout=timeout,
        function_key=function_key,
        backend_mode=backend_mode,
    )


def _update_job_poll_ui(
    progress: Any,
    status_placeholder: Any,
    status: str,
    elapsed: float,
    timeout_limit: Optional[int],
) -> None:
    if timeout_limit:
        progress.progress(min(int((elapsed / timeout_limit) * 100), 95))
        status_placeholder.info(
            f"Estado del job: {status.upper()} | {elapsed:.0f}s transcurridos"
        )
        return
    status_placeholder.info(
        f"Estado del job: {status.upper()} | {elapsed:.0f}s transcurridos | sin timeout lógico"
    )


def _job_terminal_result(
    job: dict,
    status: str,
    elapsed: float,
    timeout_limit: Optional[int],
) -> Optional[tuple[bool, Optional[dict], str]]:
    if status == "succeeded":
        return True, job.get("result"), "Estimación completada exitosamente"
    if status == "failed":
        error_payload = job.get("error") or {}
        error_message = error_payload.get("message") or str(error_payload)
        return False, None, f"El job falló: {error_message}"
    if timeout_limit and elapsed >= timeout_limit:
        return False, None, (
            f"Timeout lógico después de {timeout_limit}s. "
            f"El job puede seguir corriendo: {job.get('job_id')}"
        )
    return None


def poll_estimation_job(
    backend_url: str,
    status_url: str,
    timeout: int,
    function_key: str = "",
    backend_mode: str = BACKEND_MODE_AZURE,
    poll_interval: int = 5,
) -> tuple[bool, Optional[dict], str]:
    """Consulta el estado del job hasta que termine o expire el timeout lógico."""
    import time

    full_url = build_status_url(backend_url, status_url, backend_mode)
    headers, params = auth_headers_and_params(function_key)
    started_at = time.time()
    timeout_limit = timeout if timeout > 0 else None

    progress = st.progress(0)
    status_placeholder = st.empty()

    while True:
        try:
            response = requests.get(
                full_url,
                headers=headers,
                params=params,
                timeout=30,
            )
        except requests.exceptions.Timeout:
            status_placeholder.warning("Esperando respuesta del estado del job...")
            time.sleep(poll_interval)
            continue

        if response.status_code != 200:
            return False, None, f"Error consultando job {response.status_code}: {response.text[:200]}"

        job = response.json()
        status = job.get("status", "unknown")
        elapsed = time.time() - started_at
        _update_job_poll_ui(progress, status_placeholder, status, elapsed, timeout_limit)
        terminal_result = _job_terminal_result(job, status, elapsed, timeout_limit)
        if terminal_result:
            success, _, _ = terminal_result
            if success:
                progress.progress(100)
            return terminal_result

        time.sleep(poll_interval)


def extract_sheets_from_response(response_data: dict) -> Optional[dict]:
    """Extrae las hojas desde la respuesta."""
    if "workbook_json" in response_data and isinstance(response_data["workbook_json"], dict):
        sheets_list = response_data["workbook_json"].get("sheets", [])
        if sheets_list and isinstance(sheets_list, list):
            sheets_dict = {}
            for sheet in sheets_list:
                if isinstance(sheet, dict) and "name" in sheet and "rows" in sheet:
                    canonical_name = _canonical_workbook_sheet_name(
                        str(sheet.get("name", ""))
                    )
                    # Evita duplicados por variaciones de acentos/mayúsculas.
                    if canonical_name not in sheets_dict:
                        sheets_dict[canonical_name] = sheet["rows"]

            # Compatibilidad adicional: si backend adjunta datos por llave directa
            # pero no vienen en el array de sheets, los anexamos para visualización.
            workbook = response_data["workbook_json"]
            if (
                isinstance(workbook.get("estimacion_pert"), list)
                and "9. ESTIMACION PERT" not in sheets_dict
            ):
                sheets_dict["ESTIMACION PERT"] = workbook.get("estimacion_pert", [])

            if sheets_dict:
                return sheets_dict
    
    if "excel" in response_data and isinstance(response_data["excel"], dict):
        sheets = response_data["excel"].get("sheets", {})
        if sheets and isinstance(sheets, dict):
            return sheets
    
    if "sheets" in response_data and isinstance(response_data["sheets"], dict):
        return response_data["sheets"]
    
    return None


def create_excel_from_sheets(sheets_dict: dict) -> bytes:
    """Crea un archivo Excel en memoria desde el diccionario de hojas."""
    buffer = io.BytesIO()
    
    with pd.ExcelWriter(buffer, engine='openpyxl') as writer:
        for sheet_name, rows in sheets_dict.items():
            cleaned_sheet_name = _strip_sheet_enumeration(sheet_name)
            if rows and isinstance(rows, list) and len(rows) > 0:
                df = pd.DataFrame(rows)
                safe_sheet_name = cleaned_sheet_name[:31]
                df.to_excel(writer, sheet_name=safe_sheet_name, index=False)
            else:
                df = pd.DataFrame({"Mensaje": ["Sin datos"]})
                safe_sheet_name = cleaned_sheet_name[:31]
                df.to_excel(writer, sheet_name=safe_sheet_name, index=False)
    
    buffer.seek(0)
    return buffer.getvalue()


def _rows_to_dataframe(rows: Any) -> pd.DataFrame:
    """Convert sheet rows to editable dataframe."""
    if isinstance(rows, list) and rows:
        return pd.DataFrame(rows)
    return pd.DataFrame()


def _dataframe_to_rows(df: pd.DataFrame) -> list[dict[str, Any]]:
    """Convert dataframe back to JSON-friendly list of rows."""
    if df.empty:
        return []
    normalized = df.where(pd.notnull(df), None)
    return normalized.to_dict(orient="records")


def render_editable_sheet(
    sheet_name: str,
    rows: Any,
    editor_key: str,
    *,
    height: int = 400,
) -> tuple[pd.DataFrame, list[dict[str, Any]]]:
    """Render editable grid for any workbook sheet."""
    df = _rows_to_dataframe(rows)
    display_sheet_name = _strip_sheet_enumeration(sheet_name)
    if df.empty:
        st.warning(f"LA HOJA '{display_sheet_name.upper()}' NO TIENE DATOS.")
        return df, []

    edited_df = st.data_editor(
        df,
        use_container_width=True,
        height=height,
        num_rows="dynamic",
        key=editor_key,
    )
    return edited_df, _dataframe_to_rows(edited_df)


def _duration_text_to_hours(value: Any) -> Optional[float]:
    """Convierte textos como '14 horas' / '2 días' a horas para métricas agregadas."""
    if value is None:
        return None
    text = str(value).strip().lower()
    if not text:
        return None

    # Normalizar coma decimal
    text = text.replace(",", ".")
    parts = text.split()
    if not parts:
        return None

    try:
        amount = float(parts[0])
    except Exception:
        return None

    if "día" in text or "dias" in text or "días" in text:
        return amount * 8.0
    if "hora" in text or "hr" in text:
        return amount
    return None


def _style_pert_dataframe(df: pd.DataFrame) -> Any:
    """Resalta columnas PERT clave y filas de actividades divididas en tareas."""
    highlight_cols = {
        "tiempo_probable_sr",
        "tiempo_probable",
        "tiempo_probable (sin riesgo)",
        "actividad",
    }

    def _row_style(row: pd.Series) -> list[str]:
        is_subtask = "tarea:" in str(row.get("actividad", "")).lower()
        styles: list[str] = []
        for col in row.index:
            if col in {"tiempo_probable_sr", "tiempo_probable", "tiempo_probable (sin riesgo)"}:
                styles.append("background-color: #DDEBFF; color: #1E3A8A; font-weight: 600;")
            elif col == "actividad":
                if is_subtask:
                    styles.append("background-color: #FFF4CC; color: #7A5A00;")
                else:
                    styles.append("background-color: #F7F7F7;")
            elif is_subtask:
                styles.append("background-color: #FFFBED;")
            else:
                styles.append("")
        return styles

    return df.style.apply(_row_style, axis=1)


def _safe_option_index(options: list[str], current_value: str) -> int:
    """Return safe index for selectbox default value."""
    try:
        return options.index(current_value)
    except ValueError:
        return 0


def _normalize_literal_text(value: str) -> str:
    """Normalize text to avoid hidden-character mismatches in API literals."""
    normalized = unicodedata.normalize("NFC", (value or "").strip())
    return " ".join(normalized.split())


def _normalize_workbook_sheet_name(name: str) -> str:
    normalized = unicodedata.normalize("NFKD", str(name or "").strip().lower())
    normalized = "".join(ch for ch in normalized if not unicodedata.combining(ch))
    return " ".join(normalized.split())


def _strip_sheet_enumeration(name: str) -> str:
    """Remove numeric prefixes from workbook sheet names (e.g. '8. Riesgos')."""
    raw_name = str(name or "").strip()
    without_prefix = re.sub(r"^\s*\d+\s*[\.\-:]\s*", "", raw_name)
    return without_prefix or raw_name


_STRATEGY_SHEET_ALIASES_NORMALIZED = {
    _normalize_workbook_sheet_name("5. estrategia de implementacion"),
    _normalize_workbook_sheet_name("5. estrategia de implementación"),
    _normalize_workbook_sheet_name("5. estrategía de implementación"),
    _normalize_workbook_sheet_name("estrategia de implementacion"),
    _normalize_workbook_sheet_name("estrategia de implementación"),
    _normalize_workbook_sheet_name("estrategía de implementación"),
}


def _canonical_workbook_sheet_name(name: str) -> str:
    if _normalize_workbook_sheet_name(name) in _STRATEGY_SHEET_ALIASES_NORMALIZED:
        return "ESTRATEGIA DE IMPLEMENTACION"
    return str(name or "").strip()


def _normalize_business_context_values(business_context: dict[str, str]) -> dict[str, str]:
    """Normalize and canonicalize context values before validation/send."""
    normalized = {k: _normalize_literal_text(v) for k, v in business_context.items()}

    canonical_options = {
        "priority": ALLOWED_PRIORITIES,
        "horizon": ALLOWED_HORIZONS,
        "need_type": ALLOWED_NEED_TYPES,
        "initiative_type": ALLOWED_INITIATIVE_TYPES,
        "impacted_area": ALLOWED_IMPACTED_AREAS,
    }

    for key, allowed_values in canonical_options.items():
        raw_value = normalized.get(key, "")
        lookup = { _normalize_literal_text(v).upper(): v for v in allowed_values }
        normalized[key] = lookup.get(_normalize_literal_text(raw_value).upper(), raw_value)

    return normalized


def _to_backend_general_info(general_info_payload: dict[str, str]) -> dict[str, str]:
    """Map UI literals to backend canonical literals."""
    payload = dict(general_info_payload)
    priority_key = _normalize_literal_text(payload.get("priority", "")).upper()
    horizon_key = _normalize_literal_text(payload.get("horizon", "")).upper()
    payload["priority"] = BACKEND_PRIORITY_CANONICAL.get(priority_key, payload.get("priority", ""))
    payload["horizon"] = BACKEND_HORIZON_CANONICAL.get(horizon_key, payload.get("horizon", ""))
    return payload


def _context_rows_from_dict(context_data: dict[str, str]) -> list[dict[str, str]]:
    """Convert normalized business context into table rows."""
    rows: list[dict[str, str]] = []
    for label in BUSINESS_CONTEXT_FIELDS:
        key = BUSINESS_CONTEXT_KEY_MAP[label]
        rows.append({"Campo": label, "Valor": context_data.get(key, "")})
    return rows


def render_business_context_table() -> dict[str, str]:
    """Render editable table for business context and return normalized data."""
    st.subheader("2.1 CONTEXTO DE NEGOCIO")
    st.caption(
        "Completa todos los campos de contexto de negocio."
    )

    if "business_context_values" not in st.session_state:
        st.session_state["business_context_values"] = dict(DEFAULT_BUSINESS_CONTEXT)

    current_values = st.session_state["business_context_values"]
    priority_options = ["ALTA", "MEDIA", "BAJA"]
    need_type_options = ["EFICIENCIA", "CRECIMIENTO", "INNOVACIÓN", "CUMPLIMIENTO"]
    initiative_type_options = [
        "TRANSFORMACIÓN DIGITAL",
        "AUTOMATIZACIÓN",
        "ANALÍTICA",
        "INTEGRACIÓN IA",
        "DESARROLLO WEB",
        "DESARROLLO TRANSACCIONAL",
        "DESARROLLO MÓVIL",
        "PRODUCTO",
        "OTRO",
    ]
    impacted_area_options = [
        "OPERACIONES",
        "FINANCIERO",
        "COMERCIAL",
        "TALENTO HUMANO",
        "LEGAL",
        "GENERACIÓN DE ENERGÍA",
        "TRANSPORTE DE ENERGÍA",
        "COMERCIALIZACIÓN DE ENERGÍA",
        "DISTRIBUCIÓN DE ENERGÍA",
        "FACTURACIÓN",
        "UTILITIES",
    ]
    horizon_options = [
        "DEFENDER EL NEGOCIO",
        "RENTABILIZAR EL NEGOCIO",
        "REINVENTAR EL NEGOCIO",
    ]

    col_field, col_value = st.columns([2, 3])
    col_field.markdown("**Campo**")
    col_value.markdown("**Valor**")

    business_context = {
        "client_name": st.text_input(
            "Cliente",
            value=current_values.get("client_name", ""),
            key="business_context_client_name",
        ).strip(),
        "business_area": st.text_input(
            "Unidad/Área de Negocio/Área Solicitante",
            value=current_values.get("business_area", ""),
            key="business_context_business_area",
        ).strip(),
        "strategic_manager": st.text_input(
            "Patrocinador de Negocio/Responsable Estratégico",
            value=current_values.get("strategic_manager", ""),
            key="business_context_strategic_manager",
        ).strip(),
        "impacted_area": st.selectbox(
            "Área Impactada",
            options=impacted_area_options,
            index=_safe_option_index(
                impacted_area_options, current_values.get("impacted_area", "")
            ),
            key="business_context_impacted_area",
        ),
        "project_objective": st.text_input(
            "Objetivo del Proyecto",
            value=current_values.get("project_objective", ""),
            key="business_context_project_objective",
        ).strip(),
        "initiative_type": st.selectbox(
            "Tipo de Iniciativa",
            options=initiative_type_options,
            index=_safe_option_index(
                initiative_type_options, current_values.get("initiative_type", "")
            ),
            key="business_context_initiative_type",
        ),
        "need_type": st.selectbox(
            "Tipo de Necesidad",
            options=need_type_options,
            index=_safe_option_index(
                need_type_options, current_values.get("need_type", "")
            ),
            key="business_context_need_type",
        ),
        "priority": st.selectbox(
            "Prioridad",
            options=priority_options,
            index=_safe_option_index(priority_options, current_values.get("priority", "")),
            key="business_context_priority",
        ),
        "horizon": st.selectbox(
            "Horizonte",
            options=horizon_options,
            index=_safe_option_index(horizon_options, current_values.get("horizon", "")),
            key="business_context_horizon",
        ),
    }

    st.session_state["business_context_values"] = business_context

    return business_context


def validate_business_context(business_context: dict[str, str]) -> list[str]:
    """Validate required business context fields."""
    errors: list[str] = []

    for label, key in BUSINESS_CONTEXT_KEY_MAP.items():
        value = business_context.get(key, "").strip()
        if not value:
            errors.append(f"Falta completar '{label}' en la tabla CONTEXTO DE NEGOCIO.")

    priority = business_context.get("priority", "").strip()
    if priority and priority not in ALLOWED_PRIORITIES:
        allowed = ", ".join(sorted(ALLOWED_PRIORITIES))
        errors.append(f"Prioridad inválida ('{priority}'). Valores permitidos: {allowed}.")

    horizon = business_context.get("horizon", "").strip()
    if horizon and horizon not in ALLOWED_HORIZONS:
        allowed = ", ".join(sorted(ALLOWED_HORIZONS))
        errors.append(f"Horizonte inválido ('{horizon}'). Valores permitidos: {allowed}.")

    need_type = business_context.get("need_type", "").strip()
    if need_type and need_type not in ALLOWED_NEED_TYPES:
        allowed = ", ".join(sorted(ALLOWED_NEED_TYPES))
        errors.append(f"Tipo de Necesidad inválido ('{need_type}'). Valores permitidos: {allowed}.")

    initiative_type = business_context.get("initiative_type", "").strip()
    if initiative_type and initiative_type not in ALLOWED_INITIATIVE_TYPES:
        allowed = ", ".join(sorted(ALLOWED_INITIATIVE_TYPES))
        errors.append(
            f"Tipo de Iniciativa inválido ('{initiative_type}'). Valores permitidos: {allowed}."
        )

    impacted_area = business_context.get("impacted_area", "").strip()
    if impacted_area and impacted_area not in ALLOWED_IMPACTED_AREAS:
        allowed = ", ".join(sorted(ALLOWED_IMPACTED_AREAS))
        errors.append(
            f"Área Impactada inválida ('{impacted_area}'). Valores permitidos: {allowed}."
        )

    return errors


# ============================================================================
# MAIN APP
# ============================================================================

def main_app():
    """Aplicación principal después del login."""
    apply_corporate_styles()
    
    # ========================================================================
    # CONFIGURACIÓN DE PÁGINA
    # ========================================================================
    
    st.set_page_config(
        page_title="SISTEMA DE ESTIMACIÓN",
        page_icon="📊",
        layout="wide",
        initial_sidebar_state="expanded"
    )
    
    # ========================================================================
    # SIDEBAR - CONFIGURACIÓN
    # ========================================================================
    
    st.sidebar.title("CONFIGURACIÓN")
    
    # Info del usuario
    st.sidebar.markdown(f"**USUARIO:** {st.session_state.get('username', 'admin')}")
    
    if st.sidebar.button("CERRAR SESIÓN", use_container_width=True):
        st.session_state.clear()
        st.rerun()
    
    st.sidebar.divider()
    
    backend_mode = st.sidebar.radio(
        "TIPO DE BACKEND",
        options=[BACKEND_MODE_LOCAL, BACKEND_MODE_AZURE],
        help="Local usa FastAPI (sin /api). Azure Function usa base con /api.",
    )
    mode_backend_url, mode_endpoint, mode_function_key = get_backend_mode_defaults(backend_mode)

    if "backend_mode_prev" not in st.session_state:
        st.session_state["backend_mode_prev"] = backend_mode
    if "backend_url_input" not in st.session_state:
        st.session_state["backend_url_input"] = mode_backend_url
    if "estimate_endpoint_input" not in st.session_state:
        st.session_state["estimate_endpoint_input"] = mode_endpoint
    if "function_key_input" not in st.session_state:
        st.session_state["function_key_input"] = mode_function_key

    if backend_mode != st.session_state.get("backend_mode_prev"):
        st.session_state["backend_url_input"] = mode_backend_url
        st.session_state["estimate_endpoint_input"] = mode_endpoint
        st.session_state["function_key_input"] = mode_function_key
        st.session_state["backend_mode_prev"] = backend_mode

    backend_url = st.sidebar.text_input(
        "BACKEND URL",
        key="backend_url_input",
        help="URL base. En Azure, si no incluyes /api se agrega automáticamente.",
    )

    estimate_endpoint = st.sidebar.text_input(
        "ENDPOINT DE ESTIMACIÓN",
        key="estimate_endpoint_input",
        help="Ruta del endpoint de estimación",
    )

    function_key = st.sidebar.text_input(
        "FUNCTION KEY (OPCIONAL)",
        key="function_key_input",
        type="password",
        help="Key de Azure Function. Requerida si el endpoint usa AuthLevel.FUNCTION",
        disabled=backend_mode == BACKEND_MODE_LOCAL,
    )
    if backend_mode == BACKEND_MODE_LOCAL:
        function_key = ""

    normalized_backend_url = normalize_backend_base_url(backend_url, backend_mode)
    if backend_mode == BACKEND_MODE_AZURE and not backend_url.strip().rstrip("/").endswith("/api"):
        st.sidebar.info(f"Se usará automáticamente: {normalized_backend_url}")
    if backend_mode == BACKEND_MODE_LOCAL and backend_url.strip().rstrip("/").endswith("/api"):
        st.sidebar.warning(f"Para local se removerá /api y quedará: {normalized_backend_url}")
    
    # Timeout sin límite
    use_timeout = st.sidebar.checkbox(
        "USAR TIMEOUT",
        value=False,
        help="Desmarcar para no usar límite de tiempo"
    )
    
    if use_timeout:
        timeout = st.sidebar.number_input(
            "TIMEOUT (SEGUNDOS)",
            min_value=30,
            max_value=3600,
            value=DEFAULT_TIMEOUT,
            step=30,
            help="Tiempo máximo de espera para la respuesta"
        )
    else:
        timeout = 0  # Sin límite
        st.sidebar.info("TIMEOUT DESACTIVADO - SIN LÍMITE DE TIEMPO")
    
    fast_mode = st.sidebar.checkbox(
        "MODO RAPIDO (FAST MODE)",
        value=True,
        help=(
            "Omite los agentes de Recomendación de Patrones y Arquitectura Cloud "
            "para reducir el tiempo de ejecución (~40-60 s menos). "
            "El workbook generado no incluirá la hoja de Arquitectura."
        ),
    )

    def format_llm_model_profile(value: str) -> str:
        labels = {
            MODEL_FAST_CHAT: "gpt-5.2-chat (todo el flujo)",
            MODEL_PRO: "gpt-5-pro (Azure OpenAI, todo el flujo)",
            MODEL_CLAUDE_SONNET: "Claude Sonnet 4 (Anthropic, todo el flujo)",
        }
        return labels.get(value, value)

    llm_model_profile = st.sidebar.selectbox(
        "MODELO LLM",
        options=[MODEL_FAST_CHAT, MODEL_PRO, MODEL_CLAUDE_SONNET],
        index=0,
        format_func=format_llm_model_profile,
        help=(
            "Selecciona el modelo que ejecutará el flujo completo para comparar "
            "resultados bajo las mismas condiciones."
        ),
    )

    execution_mode = st.sidebar.radio(
        "MODO DE EJECUCIÓN",
        options=[EXECUTION_ASYNC, EXECUTION_SYNC],
        index=0,
        help=(
            "El modo asíncrono encola el trabajo y consulta el estado para evitar "
            "que la conexión HTTP principal se caiga por timeout."
        ),
    )
    if llm_model_profile in {MODEL_PRO, MODEL_CLAUDE_SONNET}:
        if execution_mode == EXECUTION_SYNC:
            st.sidebar.warning("Para modelos de mayor latencia usa ejecución asíncrona.")
        elif use_timeout:
            st.sidebar.warning("Para documentos grandes conviene desactivar el timeout.")
   

    st.sidebar.divider()

    # Botón de prueba de conexión
    if st.sidebar.button("PROBAR CONEXIÓN", use_container_width=True):
        with st.sidebar:
            with st.spinner("Verificando backend..."):
                is_healthy, message = check_backend_health(
                    backend_url,
                    timeout=5,
                    function_key=function_key,
                    backend_mode=backend_mode,
                )
                if is_healthy:
                    st.success(message.upper())
                else:
                    st.error(message.upper())
    
    st.sidebar.divider()
    st.sidebar.markdown("### INFORMACIÓN")
    st.sidebar.info(
        "**SISTEMA DE ESTIMACIÓN V2.0**\n\n"
        "PLATAFORMA MULTI-AGENTE PARA ESTIMACIÓN DE PROYECTOS TECNOLÓGICOS.\n\n"
        "FASES: A (RAG) + B (CLASIFICACIÓN) + C (RECOMENDACIÓN)"
    )
    
    # ========================================================================
    # HEADER
    # ========================================================================
    
    st.title("SISTEMA DE ESTIMACIÓN DE PROYECTOS")
    st.markdown("### PLATAFORMA MULTI-AGENTE | FASES A + B + C")
    
    st.divider()
    
    # ========================================================================
    # SECCIÓN 1: MODO DE ENTRADA
    # ========================================================================
    
    st.header("1. MODO DE ENTRADA")
    
    input_mode = st.radio(
        "SELECCIONA CÓMO INGRESAR EL REQUERIMIENTO:",
        options=["TEXTO PLANO (FASE 0)", "EJEMPLO PRECARGADO"],
        help=(
            "**TEXTO PLANO**: Escribe el requerimiento en lenguaje natural. "
            "El sistema lo estructurará automáticamente (Fase 0).\n\n"
            "**JSON ESTRUCTURADO**: Proporciona los campos estructurados directamente."
        ),
        horizontal=True
    )
    
    st.divider()
    
    # Inicializar variables
    raw_text_input = ""
    uploaded_phase0_files = None
    estimation_id_raw = "EST-2026"
    json_body_text = ""
    
    # ========================================================================
    # SECCIÓN 2: ENTRADA DE DATOS
    # ========================================================================
    
    if input_mode == "TEXTO PLANO (FASE 0)":
        st.header("2. REQUERIMIENTO EN TEXTO PLANO")
        
        st.info(
            "FASE 0 ACTIVADA: Escribe el requerimiento en lenguaje natural. "
            "El sistema lo estructurará automáticamente."
        )
        
        raw_text_input = st.text_area(
            "ESCRIBE EL REQUERIMIENTO:",
            height=350,
            placeholder=(
                "Ejemplo:\n\n"
                "Necesitamos implementar un sistema de machine learning "
                "para optimizar procesos. Actualmente tenemos notebooks "
                "que funcionan pero no están en producción..."
            ),
            help=(
                "Puedes escribir aquí, subir archivos abajo, o ambos. "
                "El backend exige al menos 50 caracteres en el texto consolidado (manual + archivos)."
            ),
            key="raw_text_input"
        )

        uploaded_phase0_files = st.file_uploader(
            "ARCHIVOS DEL REQUERIMIENTO (OPCIONAL)",
            type=["pdf", "docx", "txt", "xlsx"],
            accept_multiple_files=True,
            help=(
                "PDF, Word, texto o Excel. El contenido se extrae en el servidor y se une al texto del recuadro."
            ),
            key="phase0_file_uploader",
        )
        
        char_count = len(raw_text_input.strip())
        if char_count > 0:
            col1, col2 = st.columns([3, 1])
            with col1:
                if char_count < 50:
                    st.warning(f"{char_count} CARACTERES. MÍNIMO: 50")
                else:
                    st.success(f"{char_count} CARACTERES")
            with col2:
                st.metric("PALABRAS", len(raw_text_input.split()))

        if uploaded_phase0_files:
            n = len(uploaded_phase0_files)
            st.caption(f"Archivos seleccionados: {n} (el tamaño mínimo de 50 caracteres puede cumplirse solo con ellos)")

        st.markdown("### INFORMACIÓN ADICIONAL (OPCIONAL)")
        col1, col2 = st.columns(2)
        with col1:
            estimation_id_raw = st.text_input(
                "ID DE ESTIMACIÓN",
                value="EST-2026",
                help="Identificador único para esta estimación"
            )
    
    else:  # JSON Estructurado
        st.header("2. REQUERIMIENTO ESTRUCTURADO")
        
        st.info(
            "MODO ESTRUCTURADO: Proporciona los campos organizados. "
            "Se saltará la Fase 0."
        )
        
        col1, col2 = st.columns([3, 1])
        
        with col1:
            st.markdown("**EDITA EL JSON QUE SE ENVIARÁ AL BACKEND:**")
        
        with col2:
            if st.button("CARGAR EJEMPLO", use_container_width=True):
                st.session_state["json_body"] = json.dumps(EXAMPLE_BODY, indent=2, ensure_ascii=False)
        
        if "json_body" not in st.session_state:
            st.session_state["json_body"] = json.dumps(EXAMPLE_BODY, indent=2, ensure_ascii=False)
        
        json_body_text = st.text_area(
            "BODY JSON:",
            value=st.session_state["json_body"],
            height=400,
            key="json_body_editor"
        )

    st.divider()
    business_context = render_business_context_table()
    
    # ========================================================================
    # SECCIÓN 3: EJECUTAR ESTIMACIÓN
    # ========================================================================
    
    st.divider()
    
    col1, col2, col3, col4 = st.columns([2, 1, 1, 1])
    
    with col1:
        execute_button = st.button(
            "EJECUTAR ESTIMACIÓN",
            type="primary",
            use_container_width=True
        )
    
    with col2:
        if use_timeout:
            st.metric("TIMEOUT", f"{timeout}s")
        else:
            st.metric("TIMEOUT", "SIN LÍMITE")
    
    with col3:
        if input_mode == "TEXTO PLANO (FASE 0)":
            st.metric("FASES", "0+A+B+C")
        else:
            st.metric("FASES", "A+B+C")

    with col4:
        st.metric("MODELO", llm_model_profile)
    
    # ========================================================================
    # EJECUCIÓN Y RESULTADOS
    # ========================================================================
    
    if execute_button:
        files_list: List[Any] = []
        business_context = _normalize_business_context_values(business_context)

        context_errors = validate_business_context(business_context)
        if context_errors:
            for error in context_errors:
                st.error(error)
            st.stop()

        general_info_payload = {
            "client_name": business_context.get("client_name", ""),
            "business_area": business_context.get("business_area", ""),
            "strategic_manager": business_context.get("strategic_manager", ""),
            "impacted_area": business_context.get("impacted_area", ""),
            "project_objective": business_context.get("project_objective", ""),
            "initiative_type": business_context.get("initiative_type", ""),
            "need_type": business_context.get("need_type", ""),
            "priority": business_context.get("priority", ""),
            "horizon": business_context.get("horizon", ""),
        }
        general_info_payload = _to_backend_general_info(general_info_payload)

        # Construir body según el modo
        if input_mode == "TEXTO PLANO (FASE 0)":
            manual = (raw_text_input or "").strip()
            if uploaded_phase0_files:
                files_list = list(uploaded_phase0_files)
            if len(manual) < 50 and not files_list:
                st.error("INDICA AL MENOS 50 CARACTERES EN EL TEXTO O SUBE UNO O MÁS ARCHIVOS VÁLIDOS")
                st.stop()

            body_dict = {
                "estimation_id": estimation_id_raw,
                "raw_text": manual,
                "client_name": general_info_payload.get("client_name", ""),
                "general_info": general_info_payload,
            }

            st.info("FASE 0 ACTIVADA: ESTRUCTURANDO REQUERIMIENTO...")

        else:
            try:
                body_dict = json.loads(json_body_text)
            except json.JSONDecodeError as e:
                st.error(f"ERROR AL PARSEAR EL JSON: {str(e)}")
                st.stop()

            body_dict["general_info"] = general_info_payload
            body_dict["client_name"] = general_info_payload.get("client_name", "")
        
        # Inyectar fast_mode en el payload
        body_dict["fast_mode"] = fast_mode
        body_dict["llm_model_profile"] = llm_model_profile

        # Ejecutar POST síncrono o job asíncrono
        timeout_msg = (
            "EJECUTANDO ESTIMACIÓN ESTO PUEDE TARDAR VARIOS MINUTOS."
        )
        
        with st.spinner(timeout_msg):
            if execution_mode == EXECUTION_ASYNC:
                queued, job_data, message = start_async_estimation(
                    backend_url=backend_url,
                    endpoint=estimate_endpoint,
                    body=body_dict,
                    uploaded_files=files_list,
                    timeout=timeout,
                    function_key=function_key,
                    backend_mode=backend_mode,
                )
                if not queued or not job_data:
                    success, response_data = False, None
                else:
                    st.success(message)
                    st.caption(f"JOB ID: {job_data.get('job_id', 'unknown')}")
                    success, response_data, message = poll_estimation_job(
                        backend_url=backend_url,
                        status_url=job_data.get("status_url", ""),
                        timeout=timeout,
                        function_key=function_key,
                        backend_mode=backend_mode,
                    )
            else:
                if input_mode == "TEXTO PLANO (FASE 0)" and files_list:
                    success, response_data, message = execute_estimation_with_files(
                        backend_url=backend_url,
                        endpoint=estimate_endpoint,
                        body=body_dict,
                        uploaded_files=files_list,
                        timeout=timeout,
                        function_key=function_key,
                        backend_mode=backend_mode,
                    )
                else:
                    success, response_data, message = execute_estimation(
                        backend_url=backend_url,
                        endpoint=estimate_endpoint,
                        body=body_dict,
                        timeout=timeout,
                        function_key=function_key,
                        backend_mode=backend_mode,
                    )
        
        # Mostrar mensaje
        if success:
            st.success(message)
        else:
            st.error(message)
            st.stop()
        
        # Guardar respuesta en session_state
        st.session_state["last_response"] = response_data
        st.session_state["last_estimation_id"] = response_data.get("estimation_id", "unknown")
        st.session_state["last_input_mode"] = input_mode
    
    # ========================================================================
    # RENDERIZAR RESULTADOS
    # ========================================================================
    
    if "last_response" in st.session_state:
        st.divider()
        st.header("3. HOJAS DEL WORKBOOK (EXCEL)")

        response_data = st.session_state["last_response"]
        estimation_id = st.session_state.get("last_estimation_id", "unknown")
        st.caption(f"Estimación: **{estimation_id}**")

        sheets_dict = extract_sheets_from_response(response_data)

        if sheets_dict:
            st.subheader("WORKBOOK ESTIMACIÓN")


            # Detectar hojas de Generación/Captura de valor para combinarlas en una sola vista
            ordered_sheets = list(sheets_dict.items())
            gen_val_sheet: Optional[tuple[str, Any]] = None
            cap_val_sheet: Optional[tuple[str, Any]] = None
            pert_sheet: Optional[tuple[str, Any]] = None
            other_sheets: list[tuple[str, Any]] = []

            for name, rows in ordered_sheets:
                name_lower = str(name).lower()
                if "generacion" in name_lower and "valor" in name_lower:
                    gen_val_sheet = (name, rows)
                elif "captura" in name_lower and "valor" in name_lower:
                    cap_val_sheet = (name, rows)
                elif "pert" in name_lower:
                    pert_sheet = (name, rows)
                else:
                    other_sheets.append((name, rows))

            tab_labels: list[str] = [_strip_sheet_enumeration(name) for name, _ in other_sheets]
            has_value_combo = gen_val_sheet or cap_val_sheet
            has_pert = pert_sheet is not None
            if has_pert:
                tab_labels.append("ESTIMACIÓN PERT")
            if has_value_combo:
                tab_labels.append("GENERACIÓN Y CAPTURA DE VALOR")

            # Crear tabs según la configuración combinada
            sheet_tabs = st.tabs(tab_labels)
            edited_sheets_dict: dict[str, list[dict[str, Any]]] = {}

            # Renderizar hojas "normales"
            normal_count = len(other_sheets)
            for idx, (sheet_name, rows) in enumerate(other_sheets):
                with sheet_tabs[idx]:
                    edited_df, edited_rows = render_editable_sheet(
                        sheet_name,
                        rows,
                        editor_key=f"sheet_editor_{estimation_id}_{idx}",
                        height=400,
                    )
                    edited_sheets_dict[sheet_name] = edited_rows
                    if not edited_df.empty:
                        col1, col2 = st.columns(2)
                        with col1:
                            st.metric("FILAS", len(edited_df))
                        with col2:
                            st.metric("COLUMNAS", len(edited_df.columns))

            tab_offset = normal_count

            # Renderizar hoja PERT con métricas dedicadas
            if has_pert:
                with sheet_tabs[tab_offset]:
                    pert_name, pert_rows = pert_sheet
                    st.markdown(f"### {_strip_sheet_enumeration(pert_name)}")
                    edited_pert_df, edited_pert_rows = render_editable_sheet(
                        pert_name,
                        pert_rows,
                        editor_key=f"sheet_editor_{estimation_id}_pert",
                        height=420,
                    )
                    edited_sheets_dict[pert_name] = edited_pert_rows
                    if not edited_pert_df.empty:
                        actividades = len(edited_pert_df)
                        unique_features = (
                            edited_pert_df["feature"].nunique()
                            if "feature" in edited_pert_df.columns
                            else 0
                        )
                        if "hu_id" in edited_pert_df.columns:
                            unique_historias = edited_pert_df["hu_id"].nunique()
                        elif "historia_usuario" in edited_pert_df.columns:
                            unique_historias = edited_pert_df["historia_usuario"].nunique()
                        else:
                            unique_historias = 0
                        actividades_divididas = (
                            edited_pert_df["actividad"].astype(str).str.contains("Tarea:", case=False, na=False).sum()
                            if "actividad" in edited_pert_df.columns
                            else 0
                        )
                        avg_actividad_horas = None
                        total_actividad_horas = None
                        if "tiempo_actividad" in edited_pert_df.columns:
                            parsed = edited_pert_df["tiempo_actividad"].apply(_duration_text_to_hours)
                            parsed = parsed.dropna()
                            if len(parsed) > 0:
                                avg_actividad_horas = float(parsed.mean())
                                total_actividad_horas = float(parsed.sum())

                        col1, col2, col3, col4, col5, col6 = st.columns(6)
                        with col1:
                            st.metric("ACTIVIDADES", actividades)
                        with col2:
                            st.metric("FEATURES", unique_features)
                        with col3:
                            st.metric("HISTORIAS", unique_historias)
                        with col4:
                            st.metric("TAREAS DIVIDIDAS", int(actividades_divididas))
                        with col5:
                            if total_actividad_horas is not None:
                                st.metric("TOTAL HORAS", f"{total_actividad_horas:.1f} h")
                            else:
                                st.metric("TOTAL HORAS", "N/A")
                        with col6:
                            if avg_actividad_horas is not None:
                                st.metric("PROMEDIO ACTIVIDAD", f"{avg_actividad_horas:.1f} h")
                            else:
                                st.metric("PROMEDIO ACTIVIDAD", "N/A")
                tab_offset += 1

            # Renderizar vista combinada de Generación/Captura de valor (si existen)
            if has_value_combo:
                with sheet_tabs[tab_offset]:
                    if gen_val_sheet:
                        gen_name, gen_rows = gen_val_sheet
                        st.markdown(f"### {_strip_sheet_enumeration(gen_name)}")
                        edited_gen_df, edited_gen_rows = render_editable_sheet(
                            gen_name,
                            gen_rows,
                            editor_key=f"sheet_editor_{estimation_id}_gen",
                            height=350,
                        )
                        edited_sheets_dict[gen_name] = edited_gen_rows
                        if not edited_gen_df.empty:
                            col1, col2 = st.columns(2)
                            with col1:
                                st.metric("FILAS (GENERACIÓN)", len(edited_gen_df))
                            with col2:
                                st.metric("COLUMNAS (GENERACIÓN)", len(edited_gen_df.columns))

                        st.markdown("---")

                    if cap_val_sheet:
                        cap_name, cap_rows = cap_val_sheet
                        st.markdown(f"### {_strip_sheet_enumeration(cap_name)}")
                        edited_cap_df, edited_cap_rows = render_editable_sheet(
                            cap_name,
                            cap_rows,
                            editor_key=f"sheet_editor_{estimation_id}_cap",
                            height=350,
                        )
                        edited_sheets_dict[cap_name] = edited_cap_rows
                        if not edited_cap_df.empty:
                            col1, col2 = st.columns(2)
                            with col1:
                                st.metric("FILAS (CAPTURA)", len(edited_cap_df))
                            with col2:
                                st.metric("COLUMNAS (CAPTURA)", len(edited_cap_df.columns))
                
            # Botón de descarga
            st.divider()
            try:
                final_sheets_for_download = edited_sheets_dict if edited_sheets_dict else sheets_dict
                excel_bytes = create_excel_from_sheets(final_sheets_for_download)
                st.download_button(
                    label="DESCARGAR EXCEL (.XLSX)",
                    data=excel_bytes,
                    file_name=f"estimacion_{estimation_id}.xlsx",
                    mime="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
                    use_container_width=True
                )
            except Exception as e:
                st.error(f"ERROR AL GENERAR EXCEL: {str(e)}")
            
        else:
            st.warning("NO SE ENCONTRARON HOJAS EN LA RESPUESTA.")
        

    # ========================================================================
    # FOOTER
    # ========================================================================
    
    st.divider()
    st.markdown(
        """
        <div style='text-align: center; color: #9CA3AF; font-size: 0.9em;'>
            SISTEMA DE ESTIMACIÓN DE PROYECTOS V2.0<br>
            DESARROLLADO CON STREAMLIT + FASTAPI + AZURE OPENAI
        </div>
        """,
        unsafe_allow_html=True
    )


# ============================================================================
# ENTRY POINT
# ============================================================================

if __name__ == "__main__":
    # Verificar autenticación
    if "authenticated" not in st.session_state or not st.session_state["authenticated"]:
        show_login_page()
    else:
        main_app()

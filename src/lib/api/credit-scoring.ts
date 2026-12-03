export type CreditRiskInput = {
  Age: number;
  Sex: "male" | "female";
  Job: number;
  Housing: "own" | "rent" | "free";
  "Saving accounts": "NA" | "little" | "moderate" | "quite rich" | "rich";
  "Checking account": "NA" | "little" | "moderate" | "rich";
  "Credit amount": number;
  Duration: number;
  Purpose: string;
};

export type CreditRiskOutput = {
  prediction: "good" | "bad";
  probability: number;
  model_version?: string; // <-- dejamos como opcionales por ahora
  request_id?: string;
};

const CREDIT_SCORING_ENDPOINT = "/api/v1/credit_scoring_mlp/predict"

export async function predictCreditRisk(
  input: CreditRiskInput,
): Promise<CreditRiskOutput> {
  const baseUrl = import.meta.env.PUBLIC_API_GATEWAY_URL;

  if (!baseUrl) {
    throw new Error("La API de Credit Scoring no está configurada.");
  }

  const controller = new AbortController(); // <-- para abortar peticiones en caso de que duren demasiado tiempo
  const timeout = window.setTimeout(() => controller.abort(), 10_000);

  try {
    const response = await fetch(`${baseUrl}${CREDIT_SCORING_ENDPOINT}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
      signal: controller.signal,
    });

    const data = await response.json().catch(() => null);

    if (!response.ok) {
      throw new Error(
        data?.detail?.message ??
          data?.error?.message ??
          "La API rechazó la solicitud.",
      );
    }

    return data as CreditRiskOutput;
  } finally {
    window.clearTimeout(timeout);
  }
}


/// TAREAS ⚠️: 1. Darle al usuario el numero exacto que le falta para volver a hacer otra peticion en caso de que excedio el limite

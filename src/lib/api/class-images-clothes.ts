export type ClothesPrediction = {
  class_name: string;
  status?: string;
};

const CLASSIFIER_ENDPOINT = "/api/v1/classifier/predict";

export async function predictClothingImage(
  file: File,
): Promise<ClothesPrediction> {
  // El navegador solo conoce el gateway; nunca se conecta al microservicio de inferencia directamente.
  const baseUrl = import.meta.env.PUBLIC_API_GATEWAY_URL?.replace(/\/$/, "");

  if (!baseUrl) {
    throw new Error("La API de clasificación aún no está configurada.");
  }

  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 10_000);
  const formData = new FormData();
  formData.append("file", file);

  try {
    const response = await fetch(
      `${baseUrl}${CLASSIFIER_ENDPOINT}`,
      { method: "POST", body: formData, signal: controller.signal },
    );
    const data = await response.json().catch(() => null);

    if (!response.ok) {
      throw new Error(
        data?.detail?.message ?? data?.detail ?? "La API rechazó la imagen.",
      );
    }

    return data as ClothesPrediction;
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") {
      throw new Error("La solicitud tardó demasiado. Intenta de nuevo.");
    }
    throw error;
  } finally {
    window.clearTimeout(timeout);
  }
}

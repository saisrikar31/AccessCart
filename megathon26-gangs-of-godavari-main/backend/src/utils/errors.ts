export type ErrorCode =
  | "INVALID_REQUEST"
  | "PRODUCT_NOT_FOUND"
  | "NO_MATCHING_PRODUCTS"
  | "OUT_OF_STOCK"
  | "MISSING_INTEGRATION_CONFIG"
  | "EXTERNAL_PROVIDER_ERROR"
  | "ANUVAADHUB_NETWORK_ERROR"
  | "ANUVAADHUB_UPSTREAM_ERROR"
  | "ANUVAADHUB_INVALID_JSON"
  | "ANUVAADHUB_INVALID_RESPONSE"
  | "REQUEST_TIMEOUT"
  | "INVALID_SPEECH_INPUT"
  | "RATE_LIMIT_EXCEEDED"
  | "INVALID_CONFIRMATION"
  | "INTERNAL_ERROR"
  | "SERVICE_UNAVAILABLE";

export class AppError extends Error {
  constructor(
    public code: ErrorCode,
    public message: string,
    public statusCode: number,
    public retryable: boolean = false,
    public details?: unknown
  ) {
    super(message);
  }
}

export function invalidRequest(msg: string, details?: unknown) {
  return new AppError("INVALID_REQUEST", msg, 400, false, details);
}
export function notFound(msg: string) {
  return new AppError("PRODUCT_NOT_FOUND", msg, 404, false);
}
export function noMatch(msg: string) {
  return new AppError("NO_MATCHING_PRODUCTS", msg, 404, false);
}
export function outOfStock(msg: string) {
  return new AppError("OUT_OF_STOCK", msg, 409, false);
}
export function missingIntegration(msg: string) {
  return new AppError("MISSING_INTEGRATION_CONFIG", msg, 503, false);
}

"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.normalizeForParity = normalizeForParity;
exports.equalForParity = equalForParity;
const ignored = new Set(['folio', 'timestamp', 'createdAt', 'updatedAt', 'idBitacoraAlta', 'correlationId', 'requestId', 'traceId']);
function normalizeForParity(value) {
    if (Array.isArray(value))
        return value.map(normalizeForParity);
    if (value && typeof value === 'object') {
        return Object.fromEntries(Object.entries(value)
            .filter(([key]) => !ignored.has(key))
            .sort(([a], [b]) => a.localeCompare(b))
            .map(([key, item]) => [key, normalizeForParity(item)]));
    }
    return value;
}
function equalForParity(left, right) {
    return JSON.stringify(normalizeForParity(left)) === JSON.stringify(normalizeForParity(right));
}

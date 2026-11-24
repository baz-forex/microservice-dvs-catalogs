"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.readBrunoOperations = readBrunoOperations;
exports.verifyBrunoContract = verifyBrunoContract;
const strict_1 = __importDefault(require("node:assert/strict"));
const node_fs_1 = __importDefault(require("node:fs"));
const node_path_1 = __importDefault(require("node:path"));
const brunoDir = '/Users/phinder2024/Devs/BAZ/backend/divisas/coleccion-bruno-apd/LEGACY/CATALOGOS';
const expected = new Set([
    'GET /api/catalogos/paises', 'GET /api/catalogos/estados', 'GET /api/catalogos/divisas',
    'PUT /api/catalogos/divisas', 'POST /api/catalogos/divisas/registrar', 'GET /api/catalogos/identificaciones',
    'GET /api/catalogos/estatus-cotizacion', 'GET /api/catalogos/TipoOperacion', 'GET /api/catalogos/TipoCliente',
    'GET /api/catalogos/campanias/PerfilCliente', 'GET /api/catalogos/campanias/TipoLimite',
    'GET /api/catalogos/campanias/TipoAcumulado', 'GET /api/catalogos/campanias/Estatus',
    'GET /api/catalogos/campanias/RangoEdades'
]);
function readBrunoOperations() {
    const operations = new Set();
    for (const file of node_fs_1.default.readdirSync(brunoDir).filter(item => item.endsWith('.yml'))) {
        const source = node_fs_1.default.readFileSync(node_path_1.default.join(brunoDir, file), 'utf8');
        const method = source.match(/^\s*method:\s*(GET|PUT|POST|PATCH|DELETE)\s*$/m)?.[1];
        const url = source.match(/^\s*url:\s*"\{\{baseUrl\}\}\{\{contextPath\}\}([^"]+)"\s*$/m)?.[1];
        if (method && url && url.startsWith('/api/catalogos/'))
            operations.add(`${method} ${url}`);
    }
    return operations;
}
function verifyBrunoContract() {
    const operations = readBrunoOperations();
    strict_1.default.deepEqual(operations, expected);
    strict_1.default.equal(operations.size, 14);
    strict_1.default.equal([...operations].some(item => item.includes('/api/tef/catOperaciones')), false);
}
if (require.main === module) {
    verifyBrunoContract();
    console.log(`Bruno contract passed: ${expected.size} operations`);
}

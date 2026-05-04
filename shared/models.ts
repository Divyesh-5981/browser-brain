export type ModelId = 'gemma-4-e2b' | 'gemma-4-e4b'

export interface ModelConfig {
  id: ModelId
  hfModelId: string
  label: string
  downloadSize: string
  contextLimit: number
  dtype: 'q4f16'
}

export const MODELS: Record<ModelId, ModelConfig> = {
  'gemma-4-e2b': {
    id: 'gemma-4-e2b',
    hfModelId: 'onnx-community/gemma-4-E2B-it-ONNX',
    label: 'Gemma 4 E2B',
    downloadSize: '~500MB',
    contextLimit: 128_000,
    dtype: 'q4f16',
  },
  'gemma-4-e4b': {
    id: 'gemma-4-e4b',
    hfModelId: 'onnx-community/gemma-4-E4B-it-ONNX',
    label: 'Gemma 4 E4B',
    downloadSize: '~1.5GB',
    contextLimit: 128_000,
    dtype: 'q4f16',
  },
}

export const DEFAULT_MODEL_ID: ModelId = 'gemma-4-e2b'
export const STORAGE_KEY_MODEL = 'browser_brain_selected_model'

export function isModelId(value: unknown): value is ModelId {
  return typeof value === 'string' && value in MODELS
}

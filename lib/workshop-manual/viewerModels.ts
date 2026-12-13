/**
 * Which 3D models each Oracle's viewer offers for the Workshop Manual (2026-12-13). Plain data so
 * server pages can list the ids; the client viewers map them to loaders.
 */
/** Engine-system models from the shared library added to the Marine Oracle viewer. */
export const MARINE_SHARED_IDS = ['diesel-engine', 'clutch-pack', 'alternator', 'sys-cooling', 'sys-fuel', 'sys-air', 'sys-electrical'] as const;
/** Models in the Generator Oracle viewer. */
export const GENERATOR_MODEL_IDS = ['diesel-engine', 'alternator', 'sys-cooling', 'sys-fuel', 'sys-lubrication', 'sys-air', 'sys-electrical'] as const;

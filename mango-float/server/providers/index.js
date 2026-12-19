// File: server/providers/index.js
// Purpose: Provider registry; exports providers in priority order (first wins when merging data).

import { PROVIDER_ORDER } from '../config/providers.js';
import { mal } from './mal.provider.js';
import { anilist } from './anilist.provider.js';
import { mangadex } from './mangadex.provider.js';
import { mangaupdates } from './mangaupdates.provider.js';
import { pornhwadb } from './pornhwadb.provider.js';

const REGISTRY = { mal, anilist, mangadex, mangaupdates, pornhwadb };

export const providers = PROVIDER_ORDER.map((key) => REGISTRY[key]);

export const getProvider = (key) => REGISTRY[key] ?? null;

export const enabledProviders = () => providers.filter((provider) => provider.enabled());
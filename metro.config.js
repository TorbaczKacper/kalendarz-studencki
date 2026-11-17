const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);
// Pozwala Metro bundlować pliki migracji Drizzle (.sql).
config.resolver.sourceExts.push('sql');

module.exports = config;

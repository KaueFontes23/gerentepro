const { getDefaultConfig } = require('expo/metro-config');

/** @type {import('expo/metro-config').MetroConfig} */
const config = getDefaultConfig(__dirname);

module.exports = config;


config.resolver.sourceExts.push('cjs');
config.resolver.unstable_enablePackageExports = false;
module.exports = function (api) {
  api.cache(true);
  return {
    presets: ['babel-preset-expo'],
    // Migracje Drizzle importują pliki .sql jako stringi.
    plugins: [['inline-import', { extensions: ['.sql'] }]],
  };
};

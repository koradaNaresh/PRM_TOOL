module.exports = function (config) {
  config.set({
    frameworks: ['jasmine'],
    plugins: [require('karma-jasmine'), require('karma-chrome-launcher'), require('karma-coverage')],
    client: { jasmine: { random: true } },
    reporters: ['progress'],
    browsers: ['ChromeHeadless'],
    restartOnFileChange: true
  });
};

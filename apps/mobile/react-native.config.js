// iOS reads dog pose from Apple Vision, so the TFLite runtime only links on Android.
module.exports = {
  dependencies: {
    "react-native-fast-tflite": {
      platforms: {
        ios: null,
      },
    },
  },
};

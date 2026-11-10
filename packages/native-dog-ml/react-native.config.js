// Android has no OS-level animal pose API; that platform uses the TFLite prototype instead.
module.exports = {
  dependency: {
    platforms: {
      ios: {},
      android: null,
    },
  },
};

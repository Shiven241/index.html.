(function () {
  const KEY = "propscan.chat.history.v2";
  const storage = window.PropScanStorage;

  function load() {
    return storage.safeGet(KEY, []);
  }

  function save(messages) {
    storage.safeSet(KEY, messages);
  }

  function push(message) {
    const messages = load();
    messages.push(message);
    save(messages.slice(-80));
  }

  function clear() {
    storage.remove(KEY);
  }

  window.PropScanHistory = { load, save, push, clear };
})();

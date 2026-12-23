import test from "node:test";
import assert from "node:assert/strict";
import { listen, prepareMic } from "../src/speech";

test("downloads local English on demand and never falls back to remote recognition", async () => {
  let installed = false;
  const calls: string[] = [];
  class Local {
    processLocally = false;
    interimResults = false;
    lang = "";
    onstart = () => {};
    onerror = (_event: { error: string }) => {};
    static async available(options: unknown) {
      assert.deepEqual(options, { langs: ["en-US"], processLocally: true });
      return installed ? "available" : "downloadable";
    }
    static async install(options: unknown) {
      assert.deepEqual(options, { langs: ["en-US"], processLocally: true });
      installed = true;
      return true;
    }
    start() {
      assert.equal(this.processLocally, true);
      assert.equal(this.lang, "en-US");
      assert.equal(this.interimResults, true);
      this.onstart();
      this.onerror({ error: "no-speech" });
    }
    abort() {}
  }

  Object.defineProperty(globalThis, "window", {
    configurable: true,
    value: { SpeechRecognition: Local },
  });
  try {
    assert.equal(await prepareMic(), null);
    assert.equal(installed, true);
    const stop = listen(
      () => {},
      (message) => calls.push(message),
      (active) => calls.push(String(active)),
    );
    stop();
    assert.deepEqual(calls, ["true", "false"]);
    Reflect.set(window, "SpeechRecognition", class RemoteOnly {});
    assert.match((await prepareMic()) ?? "", /chưa hỗ trợ/);
  } finally {
    Reflect.deleteProperty(globalThis, "window");
  }
});

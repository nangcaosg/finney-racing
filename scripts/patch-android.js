import { existsSync } from 'node:fs'; if(!existsSync('android/variables.gradle')) process.exit(0);
import { readFileSync, writeFileSync } from "node:fs";
function patch(path, fn) {
  writeFileSync(path, fn(readFileSync(path, "utf8")));
}
patch("android/variables.gradle", (s) => {
  for (const [key, n] of Object.entries({
    minSdkVersion: 24,
    compileSdkVersion: 36,
    targetSdkVersion: 36,
  })) {
    const re = new RegExp(key + "\\s*=\\s*\\d+");
    if (!re.test(s)) throw Error(key);
    s = s.replace(re, key + " = " + n);
  }
  return s;
});
for (const file of [
  "android/app/build.gradle",
  "node_modules/@capacitor/android/capacitor/build.gradle",
])
  patch(file, (s) =>
    s.replaceAll("proguard-android.txt", "proguard-android-optimize.txt"),
  );
patch("android/app/src/main/AndroidManifest.xml", (s) =>
  s.includes("android.permission.RECORD_AUDIO")
    ? s
    : s.replace(
        "</manifest>",
        '<uses-permission android:name="android.permission.RECORD_AUDIO" />\n<uses-feature android:name="android.hardware.microphone" android:required="false" />\n</manifest>',
      ),
);


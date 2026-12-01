// Container capabilities (小红书小工具 JS API, window.xhs.miniTool), following the online doc
// (miniapp-sandbox.xiaohongshu.com/minitool/doc, updated 2026-11-25):
//  - Storage (setStorage/getStorage, client 9.46+) is the only persistence. If the client version is unknown or too old,
//    or the API is missing, we keep data in memory only and never fall back to browser storage.
//  - Clipboard and long-press menus are disabled, so codes go out through the comment editor (interactionOpenApi, 9.49+)
//    or are shown as selectable text.
//  - Images: saveImageToPhotosAlbum / postNote (with writeTempFile for a local path when available).
// Every call checks the method exists; nothing here throws.
(function (root) {
  "use strict";
  var KEY = "fbti_mt";
  function readBuildVersion(lo) {
    var env = lo && lo.miniToolEnv, v = env && env.buildVersion;
    if (typeof v !== "number" && typeof v !== "string") return null;
    if (!/^[1-9]\d{6,}$/.test(String(v))) return null;
    var n = Number(v);
    return Number.isSafeInteger(n) ? n : null;
  }
  var versionP = null;
  function buildVersion() {
    if (versionP) return versionP;
    var xhs = root.xhs, v = readBuildVersion(xhs && xhs.launchOptions);
    if (v !== null) return (versionP = Promise.resolve(v));
    var mt = xhs && xhs.miniTool;
    if (!mt || typeof mt.getLaunchOptions !== "function") return (versionP = Promise.resolve(null));
    return (versionP = Promise.resolve().then(function () { return mt.getLaunchOptions(); }).then(readBuildVersion, function () { return null; }));
  }
  /** The miniTool object if the client is at least `min` (e.g. 9460; 0 = no version requirement) and has all methods. */
  function tool(min, names) {
    return buildVersion().then(function (bv) {
      if (min) { var cv = bv ? Math.floor(bv / 1000) : null; if (cv === null || cv < min) return null; }
      var mt = root.xhs && root.xhs.miniTool;
      if (!mt || !names.every(function (n) { return typeof mt[n] === "function"; })) return null;
      return mt;
    }, function () { return null; });
  }
  function call(mt, name, arg) { return Promise.resolve().then(function () { return mt[name](arg); }); }
  /** data URL → local temp file path when writeTempFile exists, else the data URL itself. */
  function localImage(dataUrl, needPath) {
    return tool(0, ["writeTempFile"]).then(function (mt) {
      if (!mt) return needPath ? null : dataUrl;
      return call(mt, "writeTempFile", { data: dataUrl }).then(function (r) { return (r && r.filePath) || (needPath ? null : dataUrl); }, function () { return needPath ? null : dataUrl; });
    });
  }

  var P = {
    /** → Promise<{ ok: boolean, data: object }>. ok = container storage is usable. */
    load: function () {
      return tool(9460, ["getStorage", "setStorage"]).then(function (mt) {
        if (!mt) return { ok: false, data: {} };
        return call(mt, "getStorage", { key: KEY }).then(function (r) {
          var data = {};
          try { data = r && typeof r.data === "string" ? JSON.parse(r.data) || {} : {}; } catch (e) { data = {}; }
          return { ok: true, data: data };
        }, function () { return { ok: true, data: {} }; }); // key not set yet, or a read error: start empty, keep saving
      });
    },
    /** → Promise<boolean> */
    save: function (obj) {
      return tool(9460, ["setStorage"]).then(function (mt) {
        if (!mt) return false;
        var s; try { s = JSON.stringify(obj); } catch (e) { return false; }
        return call(mt, "setStorage", { key: KEY, data: s }).then(function (r) { return !!r && r.errMsg === "setStorage:ok"; }, function () { return false; });
      });
    },
    /** → Promise<"ok" | "unsupported" | "fail"> */
    saveImage: function (dataUrl) {
      return tool(0, ["saveImageToPhotosAlbum"]).then(function (mt) {
        if (!mt) return "unsupported";
        return localImage(dataUrl).then(function (path) {
          return call(mt, "saveImageToPhotosAlbum", { filePath: path }).then(function () { return "ok"; }, function () { return "fail"; });
        });
      });
    },
    /** o: { title, content, dataUrls: [1–18 data URLs] } → Promise<"ok" | "unsupported" | "fail"> (user-triggered; the user edits and publishes) */
    postNote: function (o) {
      return tool(0, ["postNote"]).then(function (mt) {
        if (!mt) return "unsupported";
        var urls = (o.dataUrls || [o.dataUrl]).slice(0, 18);
        return urls.reduce(function (pr, u) { return pr.then(function (paths) { return localImage(u).then(function (p) { return paths.concat(p); }); }); }, Promise.resolve([])).then(function (paths) {
          return call(mt, "postNote", { title: o.title.slice(0, 20), content: o.content.slice(0, 1000), pageType: "photo_publish", mediaInfo: { image_resources: paths.map(function (p) { return { url: p }; }) } })
            .then(function () { return "ok"; }, function () { return "fail"; });
        });
      });
    },
    /** Can we open the comment editor? → Promise<boolean> */
    canComment: function () { return tool(9490, ["interactionOpenApi"]).then(function (mt) { return !!mt; }); },
    /** o: { content, dataUrl? } → Promise<"ok" | "unsupported" | "fail">. The container closes the tool and opens the comment editor. */
    comment: function (o) {
      return tool(9490, ["interactionOpenApi"]).then(function (mt) {
        if (!mt) return "unsupported";
        var img = o.dataUrl ? localImage(o.dataUrl, true) : Promise.resolve(null);
        return img.then(function (path) {
          var payload = { action: "post_comment", content: o.content };
          if (path) payload.media_bean = [{ media_type: "image", cover_image_url: path }];
          return call(mt, "interactionOpenApi", { payload: payload, saveToAlbum: false }).then(function (r) { return r && r.routed === false ? "fail" : "ok"; }, function () { return "fail"; });
        });
      });
    },
  };
  root.FBTI_PLATFORM = P;
})(window);

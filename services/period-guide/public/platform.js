// 小红书小工具容器能力（window.xhs.miniTool），按在线文档（2026-11-25 更新）与 minitool-zip-builder 1.11.1：
//  - 存储只用容器 Storage（setStorage / getStorage，客户端 9.46+）。版本未知、方法缺失或调用失败时只存在内存里，
//    绝不回退到浏览器存储。
//  - 存图：saveImageToPhotosAlbum（9.42+），大图先 writeTempFile；发笔记：postNote；振动：vibrateShort（9.50+）。
// 每次调用都先检查版本和方法，任何失败都不会抛出。参考 marketing/fbti/xhs-minitool/src/platform.js。
(function (root) {
  "use strict";
  var KEY = "period_guide_v3";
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
  function tool(min, names) {
    return buildVersion().then(function (bv) {
      if (min) { var cv = bv ? Math.floor(bv / 1000) : null; if (cv === null || cv < min) return null; }
      var mt = root.xhs && root.xhs.miniTool;
      if (!mt || !names.every(function (n) { return typeof mt[n] === "function"; })) return null;
      return mt;
    }, function () { return null; });
  }
  function call(mt, name, arg) { return Promise.resolve().then(function () { return mt[name](arg); }); }
  function localImage(dataUrl) {
    return tool(0, ["writeTempFile"]).then(function (mt) {
      if (!mt) return dataUrl;
      return call(mt, "writeTempFile", { data: dataUrl }).then(function (r) { return (r && r.filePath) || dataUrl; }, function () { return dataUrl; });
    });
  }
  var P = {
    /** → Promise<{ ok, data }>，ok = 容器存储可用；读取失败时 data 为 null（不要用默认值覆盖） */
    load: function () {
      return tool(9460, ["getStorage", "setStorage"]).then(function (mt) {
        if (!mt) return { ok: false, data: {} };
        return call(mt, "getStorage", { key: KEY }).then(function (r) {
          var raw = r && r.data;
          if (raw === null || raw === undefined || raw === "") return { ok: true, data: {} };
          try { return { ok: true, data: JSON.parse(raw) || {} }; } catch (e) { return { ok: true, data: null }; }
        }, function () { return { ok: true, data: null }; });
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
      return tool(9420, ["saveImageToPhotosAlbum"]).then(function (mt) {
        if (!mt) return "unsupported";
        return localImage(dataUrl).then(function (path) {
          return call(mt, "saveImageToPhotosAlbum", { filePath: path }).then(function () { return "ok"; }, function () { return "fail"; });
        });
      });
    },
    /** o: { title, content, dataUrl } → Promise<"ok" | "unsupported" | "fail">；只唤起发布页，由用户编辑和发布 */
    postNote: function (o) {
      return tool(0, ["postNote"]).then(function (mt) {
        if (!mt) return "unsupported";
        return localImage(o.dataUrl).then(function (path) {
          return call(mt, "postNote", { title: o.title.slice(0, 20), content: o.content.slice(0, 1000), pageType: "photo_publish", mediaInfo: { image_resources: [{ url: path }] } })
            .then(function () { return "ok"; }, function () { return "fail"; });
        });
      });
    },
    /** 启动参数里的窗口信息快照（可用于首帧布局；按钮可能尚未完成布局），没有则 null */
    windowInfoSync: function () {
      var xhs = root.xhs, lo = xhs && xhs.launchOptions, env = lo && lo.miniToolEnv;
      return (env && env.windowInfo) || null;
    },
    /** getWindowInfo（9.49+）：容器尺寸、安全区、顶部按钮 / 胶囊位置 → Promise<info | null> */
    windowInfo: function () {
      return tool(9490, ["getWindowInfo"]).then(function (mt) {
        if (!mt) return null;
        return call(mt, "getWindowInfo").then(function (r) { return r || null; }, function () { return null; });
      });
    },
    /** 是否运行在小工具容器里（有 window.xhs.miniTool） */
    inContainer: function () { return !!(root.xhs && root.xhs.miniTool); },
    /** 轻触感反馈：type = light / medium / heavy；不支持时什么都不做 */
    vibrate: function (type) {
      return tool(9500, ["vibrateShort"]).then(function (mt) {
        if (mt) return call(mt, "vibrateShort", { type: type || "light" }).catch(function () {});
      });
    },
  };
  root.PG_PLATFORM = P;
})(window);

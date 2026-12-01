// 小红书小工具容器能力封装（window.xhs.miniTool），依据在线文档（miniapp-sandbox.xiaohongshu.com/minitool/doc，2026-11-25 更新）。
// 沿用 marketing/fbti/xhs-minitool/src/platform.js 的做法：
//  - 只用容器 Storage（setStorage / getStorage，9.46+）持久化；版本未知、过低或接口缺失时只存内存，不回退浏览器存储。
//  - 剪贴板和长按菜单被禁用：起点码通过评论区草稿（interactionOpenApi，9.49+）发出，或显示为可选中的文字。
//  - 图片：saveImageToPhotosAlbum（9.42+）/ postNote，先 writeTempFile 换本地路径。
// 每次调用都先检查方法是否存在；这里的函数都不会抛异常。
(function (root) {
  "use strict";
  var KEY = "rjia_mt";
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
  // min：最低客户端版本判断值（如 9460；0 = 不限）。buildVersion 末三位是编译序号，比较时去掉。
  function tool(min, names) {
    return buildVersion().then(function (bv) {
      if (min) { var cv = bv ? Math.floor(bv / 1000) : null; if (cv === null || cv < min) return null; }
      var mt = root.xhs && root.xhs.miniTool;
      if (!mt || !names.every(function (n) { return typeof mt[n] === "function"; })) return null;
      return mt;
    }, function () { return null; });
  }
  function call(mt, name, arg) { return Promise.resolve().then(function () { return mt[name](arg); }); }
  function localImage(dataUrl, needPath) {
    return tool(0, ["writeTempFile"]).then(function (mt) {
      if (!mt) return needPath ? null : dataUrl;
      return call(mt, "writeTempFile", { data: dataUrl }).then(function (r) { return (r && r.filePath) || (needPath ? null : dataUrl); }, function () { return needPath ? null : dataUrl; });
    });
  }
  var P = {
    // → Promise<{ ok, data }>；ok = 容器存储可用
    load: function () {
      return tool(9460, ["getStorage", "setStorage"]).then(function (mt) {
        if (!mt) return { ok: false, data: {} };
        return call(mt, "getStorage", { key: KEY }).then(function (r) {
          var data = {};
          try { data = r && typeof r.data === "string" ? JSON.parse(r.data) || {} : {}; } catch (e) { data = {}; }
          return { ok: true, data: data };
        }, function () { return { ok: true, data: {} }; });
      });
    },
    // → Promise<boolean>
    save: function (obj) {
      return tool(9460, ["setStorage"]).then(function (mt) {
        if (!mt) return false;
        var s; try { s = JSON.stringify(obj); } catch (e) { return false; }
        return call(mt, "setStorage", { key: KEY, data: s }).then(function (r) { return !!r && r.errMsg === "setStorage:ok"; }, function () { return false; });
      });
    },
    // → Promise<"ok" | "unsupported" | "fail">
    saveImage: function (dataUrl) {
      return tool(9420, ["saveImageToPhotosAlbum"]).then(function (mt) {
        if (!mt) return "unsupported";
        return localImage(dataUrl).then(function (path) {
          return call(mt, "saveImageToPhotosAlbum", { filePath: path }).then(function () { return "ok"; }, function () { return "fail"; });
        });
      });
    },
    // o: { title, content, dataUrl } → Promise<"ok" | "unsupported" | "fail">
    postNote: function (o) {
      return tool(0, ["postNote"]).then(function (mt) {
        if (!mt) return "unsupported";
        return localImage(o.dataUrl).then(function (path) {
          return call(mt, "postNote", { title: o.title.slice(0, 20), content: o.content.slice(0, 1000), pageType: "photo_publish", mediaInfo: { image_resources: [{ url: path }] } })
            .then(function () { return "ok"; }, function () { return "fail"; });
        });
      });
    },
    // → Promise<info | null>：窗口尺寸、安全区、顶部按钮位置（9.49+；胶囊矩形 9.55+）
    windowInfo: function () {
      return tool(9490, ["getWindowInfo"]).then(function (mt) {
        if (!mt) return null;
        return call(mt, "getWindowInfo").then(function (r) { return r || null; }, function () { return null; });
      });
    },
    canComment: function () { return tool(9490, ["interactionOpenApi"]).then(function (mt) { return !!mt; }); },
    // o: { content, dataUrl? } → Promise<"ok" | "unsupported" | "fail">。调用后容器会关闭小工具，再拉起评论区。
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
    }
  };
  root.RJ_PLATFORM = P;
})(window);

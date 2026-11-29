/** 表单里的参与人和已保存的是否不同；不同就不许发起，否则会按旧内容发出去。 */
export function participantsChanged(saved, rows) {
  const shape = (r) => [r.id ?? "", r.role, r.name.trim(), (r.email ?? "").trim(), r.locale ?? ""].join("\n");
  const filled = rows.filter((r) => r.id || r.name.trim() || (r.email ?? "").trim());
  return JSON.stringify(saved.map(shape)) !== JSON.stringify(filled.map(shape));
}

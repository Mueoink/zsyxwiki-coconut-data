export function element(tagName, options = {}, children = []) {
  const node = document.createElement(tagName);
  const { className, text, attrs = {}, dataset = {} } = options;
  if (className) node.className = className;
  if (text !== undefined) node.textContent = String(text);
  for (const [name, value] of Object.entries(attrs)) {
    if (value !== undefined && value !== null) node.setAttribute(name, String(value));
  }
  for (const [name, value] of Object.entries(dataset)) {
    if (value !== undefined && value !== null) node.dataset[name] = String(value);
  }
  node.append(...children.filter(Boolean));
  return node;
}

export function replaceChildren(target, children) {
  target.replaceChildren(...children.filter(Boolean));
}

export function textList(values) {
  return values.filter((value) => typeof value === "string" && value.trim()).join(" ");
}

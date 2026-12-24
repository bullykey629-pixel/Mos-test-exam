// Defensive DOM guard against browser auto-translators (e.g. Chrome Google Translate)
// and extensions that wrap React text nodes in <font> elements, which otherwise causes
// React 19 reconciliation to throw NotFoundError on insertBefore / removeChild / replaceChild.
declare global {
  interface Window {
    __testboxDomGuardInstalled?: boolean;
  }
}

if (typeof window !== "undefined" && !window.__testboxDomGuardInstalled) {
  window.__testboxDomGuardInstalled = true;

  if (typeof Node === "function" && Node.prototype) {
    const originalRemoveChild = Node.prototype.removeChild;
    Node.prototype.removeChild = function <T extends Node>(child: T): T {
      if (child && child.parentNode !== this) {
        return child;
      }
      try {
        return originalRemoveChild.call(this, child) as T;
      } catch (err) {
        if (err instanceof DOMException && err.name === "NotFoundError") {
          return child;
        }
        throw err;
      }
    };

    const originalInsertBefore = Node.prototype.insertBefore;
    Node.prototype.insertBefore = function <T extends Node>(
      newNode: T,
      referenceNode: Node | null
    ): T {
      if (referenceNode && referenceNode.parentNode !== this) {
        try {
          return originalInsertBefore.call(this, newNode, null) as T;
        } catch {
          return newNode;
        }
      }
      try {
        return originalInsertBefore.call(this, newNode, referenceNode) as T;
      } catch (err) {
        if (err instanceof DOMException && err.name === "NotFoundError") {
          try {
            return originalInsertBefore.call(this, newNode, null) as T;
          } catch {
            return newNode;
          }
        }
        throw err;
      }
    };

    const originalReplaceChild = Node.prototype.replaceChild;
    Node.prototype.replaceChild = function <T extends Node>(newChild: Node, oldChild: T): T {
      if (oldChild && oldChild.parentNode !== this) {
        try {
          originalInsertBefore.call(this, newChild, null);
        } catch {
          // ignore
        }
        return oldChild;
      }
      try {
        return originalReplaceChild.call(this, newChild, oldChild) as T;
      } catch (err) {
        if (err instanceof DOMException && err.name === "NotFoundError") {
          return oldChild;
        }
        throw err;
      }
    };
  }
}

export {};

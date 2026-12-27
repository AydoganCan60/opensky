// A window with one place to write, as Mail has it (an editable web view) or as TextEdit has it.
import AppKit
import WebKit
let args = CommandLine.arguments, kind = args[1], dir = args[2]
final class App: NSObject, NSApplicationDelegate, WKScriptMessageHandler, WKNavigationDelegate {
  var window: NSWindow!, web: WKWebView?, text: NSTextView?, log: [String] = []
  func applicationDidFinishLaunching(_ n: Notification) {
    window = NSWindow(contentRect: NSRect(x: 200, y: 200, width: 700, height: 400), styleMask: [.titled, .closable], backing: .buffered, defer: false)
    if kind.hasPrefix("web") {
      let c = WKWebViewConfiguration()
      c.allowsInlinePredictions = kind.contains("predict")
      c.userContentController.add(self, name: "log")
      let v = WKWebView(frame: window.contentView!.bounds, configuration: c); v.navigationDelegate = self
      v.autoresizingMask = [.width, .height]
      if kind.contains("mail") { v.setValue(true, forKey: "editable") }
      window.contentView!.addSubview(v); web = v
      if kind.contains("area") {
        v.loadHTMLString("<body><textarea autofocus spellcheck style='width:90%;height:300px;font:14px Helvetica'></textarea><script>const say=(s)=>webkit.messageHandlers.log.postMessage(s);addEventListener('keydown',(e)=>say('down '+JSON.stringify(e.key)),true);addEventListener('input',(e)=>say('input '+e.inputType+' '+JSON.stringify(e.data)),true)</script></body>", baseURL: nil)
        window.makeFirstResponder(v); window.makeKeyAndOrderFront(nil); NSApp.activate(ignoringOtherApps: true)
        Timer.scheduledTimer(withTimeInterval: 0.05, repeats: true) { _ in self.tick() }
        return
      }
      let editable = kind.contains("mail") ? "" : " contenteditable"
      v.loadHTMLString("<body style='font: 14px Helvetica'\(editable)><script>const say=(s)=>webkit.messageHandlers.log.postMessage(s);addEventListener('keydown',(e)=>say('down '+JSON.stringify(e.key)),true);addEventListener('beforeinput',(e)=>say('before '+e.inputType+' '+JSON.stringify(e.data)),true);addEventListener('input',(e)=>say('input '+e.inputType+' '+JSON.stringify(e.data)),true)</script></body>", baseURL: nil)
      window.makeFirstResponder(v)
    } else {
      let s = NSTextView.scrollableTextView(); s.frame = window.contentView!.bounds
      text = (s.documentView as! NSTextView); window.contentView!.addSubview(s); window.makeFirstResponder(text)
    }
    window.makeKeyAndOrderFront(nil); NSApp.activate(ignoringOtherApps: true)
    Timer.scheduledTimer(withTimeInterval: 0.05, repeats: true) { _ in self.tick() }
  }
  func webView(_ w: WKWebView, didFinish n: WKNavigation!) { w.evaluateJavaScript("(document.querySelector('textarea')||document.body).focus();1") }
  func userContentController(_ c: WKUserContentController, didReceive m: WKScriptMessage) { log.append(m.body as! String) }
  func put(_ s: String) { try? s.write(toFile: dir + "/now.txt", atomically: true, encoding: .utf8); try? log.joined(separator: "\n").write(toFile: dir + "/log.txt", atomically: true, encoding: .utf8) }
  func tick() {
    let reset = dir + "/reset"
    if FileManager.default.fileExists(atPath: reset) {
      try? FileManager.default.removeItem(atPath: reset); log = []
      web?.evaluateJavaScript("if(document.querySelector('textarea')){const t=document.querySelector('textarea');t.value='';t.focus()}else{document.body.querySelectorAll('*:not(script)').forEach(n=>n.remove());[...document.body.childNodes].forEach(n=>n.nodeName!='SCRIPT'&&n.remove());document.body.focus();getSelection().collapse(document.body,0)};1")
      text?.string = ""; NSApp.activate(ignoringOtherApps: true)
    }
    if let t = text { put(t.string) } else { web!.evaluateJavaScript("document.querySelector('textarea')?.value ?? document.body.innerText") { v, _ in self.put((v as? String) ?? "") } }
  }
}
let app = NSApplication.shared, delegate = App(); app.setActivationPolicy(.regular)
let menu = NSMenu(), item = NSMenuItem(); menu.addItem(item); let edit = NSMenu(title: "Edit"); edit.addItem(withTitle: "Select All", action: #selector(NSText.selectAll(_:)), keyEquivalent: "a"); item.submenu = edit; app.mainMenu = menu
app.delegate = delegate; app.run()

// Another app that looks at every key first, such as a text expander or a
// keyboard remapper. It passes each one on after some milliseconds.
import Cocoa
let ms = UInt32(CommandLine.arguments[1])! * 1000
let place: CGEventTapLocation = CommandLine.arguments[2] == "hid" ? .cghidEventTap : .cgSessionEventTap
let mask = CGEventMask(1 << CGEventType.keyDown.rawValue) | CGEventMask(1 << CGEventType.keyUp.rawValue)
var delay = ms
let tap = CGEvent.tapCreate(tap: place, place: .headInsertEventTap, options: .defaultTap, eventsOfInterest: mask, callback: { _, _, event, info in
  usleep(info!.load(as: UInt32.self)); return Unmanaged.passUnretained(event) }, userInfo: &delay)
guard let tap = tap else { print("no tap"); exit(1) }
CFRunLoopAddSource(CFRunLoopGetCurrent(), CFMachPortCreateRunLoopSource(nil, tap, 0), .commonModes)
CGEvent.tapEnable(tap: tap, enable: true); print("tap ready"); fflush(stdout)
CFRunLoopRun()

import assert from "node:assert/strict";
import { test } from "node:test";
import { ControllerRepeater, sampleController,SquarePress } from "../web/controller.ts";

const pad = (pressed: number[] = [], axes = [0, 0]) => ({ buttons: Array.from({ length: 18 }, (_, i) => ({ pressed: pressed.includes(i), value: pressed.includes(i) ? 1 : 0 })), axes });

test("browser control maps D-pad, sticks, triggers, accept, return, and options", () => {
  assert.deepEqual(sampleController(pad([15, 7, 9])), { direction: "ArrowRight", keys: ["]", "o"] });
  assert.equal(sampleController(pad([], [-.8, 0])).direction, "ArrowLeft");
  assert.equal(sampleController(pad([], [.2, -.2])).direction, null);
  assert.deepEqual(sampleController(pad([0, 1])).keys, ["Enter", "Escape"]);
});

test("accept edges are observed even between directional repeat intervals", () => {
  const repeat = new ControllerRepeater();
  assert.deepEqual(repeat.step(sampleController(pad([0])), 0), ["Enter"]);
  assert.deepEqual(repeat.step(sampleController(pad()), 20), []);
  assert.deepEqual(repeat.step(sampleController(pad([0])), 50), ["Enter"]);
  assert.deepEqual(repeat.step(sampleController(pad([0])), 900), []);
});
test("touchpad click maps to settings without repeating while held",()=>{
 const sample=sampleController(pad([17]));assert.deepEqual(sample.keys,["p"]);
 const repeat=new ControllerRepeater();assert.deepEqual(repeat.step(sample,0),["p"]);assert.deepEqual(repeat.step(sample,900),[]);
});

test("navigation repeats after delay while menus and accept never auto-repeat", () => {
  const repeat = new ControllerRepeater();
  const held = sampleController(pad([7, 9]));
  assert.deepEqual(repeat.step(held, 0), ["]", "o"]);
  assert.deepEqual(repeat.step(held, 100), []);
  assert.deepEqual(repeat.step(held, 360), ["]"]);
  assert.deepEqual(repeat.step(held, 400), []);
  assert.deepEqual(repeat.step(held, 490), ["]"]);
  repeat.reset();
  assert.deepEqual(repeat.step(sampleController(pad([15])), 500), ["ArrowRight"]);
});

test("library Square delays progress and distinguishes tap from a 1.2-second hold",()=>{
 const repeat=new ControllerRepeater(),held=sampleController(pad([2])),released=sampleController(pad());
 assert.deepEqual(repeat.step(held,0,true),[]);
 assert.deepEqual(repeat.step(held,249,true),[]);
 assert.deepEqual(repeat.step(released,249,true),["f"]);
 assert.deepEqual(repeat.step(held,300,true),[]);
 assert.deepEqual(repeat.step(held,550,true),["square-progress-0"]);
 assert.deepEqual(repeat.step(released,750,true),["square-cancel","f"]);
 assert.deepEqual(repeat.step(held,1000,true),[]);
 assert.deepEqual(repeat.step(held,2199,true),["square-progress-95"]);
 assert.deepEqual(repeat.step(held,2200,true),["square-cancel","square-hold"]);
 assert.deepEqual(repeat.step(held,2250,false),[]);
 assert.deepEqual(repeat.step(released,2300,false),[]);
 assert.deepEqual(repeat.step(held,2350,false),["f"]);
});
test("square progress cancels on navigation, unsupported scope and disconnect without opening anything",()=>{
 const p=new SquarePress();p.step(true,true,true,0);assert.deepEqual(p.step(true,false,true,250),["square-progress-0"]);
 assert.deepEqual(p.step(true,false,false,300),["square-cancel"]);
 assert.deepEqual(p.step(false,false,true,350),[]);
 p.step(true,true,true,400);p.reset();assert.deepEqual(p.step(false,false,true,2000),[]);
});


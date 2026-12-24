// 6 城外街市. X 6800-10300 of source/scroll.png, built in two halves: street-west.js (X < 8550) and street-east.js.
// The contract: SEGMENTS.md, "How to build a segment".
import * as west from './street-west.js';
import * as east from './street-east.js';
export default {
  id: 'street', name: '城外街市', x: [6800, 10300], home: [8550, 700], seed: 103, view: { pitch: 49, dist: 74 },
  people: null,                                      // each half exports its own figures and calls K.people(list)
  *build(K) { yield* west.build(K); yield* east.build(K); },
};

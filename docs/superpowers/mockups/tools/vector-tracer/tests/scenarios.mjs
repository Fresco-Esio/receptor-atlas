/* Scenarios. Each run is an async arrow function executed in the page; it uses window.H (tests/helpers.js)
   and window.VT (the app's test API). After H.reset() the view maps 1 unit to 1 CSS px, origin at the canvas's
   top-left, so the coordinates below are document coordinates. Every check is recorded with H.check. */
export const groups = {
  tools: [
    { name: 'pen-corners-and-smooth-drag', run: async () => {
      H.reset(); VT.setTool('pen');
      await H.penPath([[200, 150], [300, 150], [300, 250, 330, 250], [400, 250]]);
      await H.key('Escape');
      const s = H.shapes();
      H.check('one path, four nodes', s.length === 1 && H.nodeCount(s[0]) === 4, H.J(s.map(H.nodeCount)));
      const n = H.nodesOf(s[0]);
      H.check('corner nodes are not smooth', n[0].s === false && n[1].s === false, H.J([n[0].s, n[1].s]));
      H.check('dragged node is smooth with symmetric handles', n[2].s === true && H.close(n[2].o, [330, 250]) && H.close(n[2].i, [270, 250]), H.J([n[2].p, n[2].i, n[2].o]));
      H.check('pen ended by Escape', VT.state().pen === null);
    } },
    { name: 'pen-alt-drag-breaks-symmetry', run: async () => {
      H.reset(); VT.setTool('pen');
      H.pd(500, 300); await H.sleep(5); H.pm(530, 300, { buttons: 1, alt: true }); await H.sleep(5); H.pu(530, 300, { alt: true });
      await H.key('Escape');
      const n = H.nodesOf(H.shapes()[0])[0];
      H.check('alt-drag leaves the node a corner with only the outgoing handle', n.s === false && H.close(n.o, [530, 300]) && H.close(n.i, n.p), H.J(n));
    } },
    { name: 'pen-resume-from-endpoint', run: async () => {
      H.reset(); VT.setTool('pen');
      await H.penPath([[100, 100], [200, 100], [200, 200]]);
      await H.key('Escape');
      const id = H.shapes()[0].id;
      await H.click(200, 200);   // the end endpoint with the pen idle: resumes this path
      H.check('clicking an open endpoint resumes that path', VT.state().pen && VT.state().pen.sid === id, H.J(VT.state().pen));
      await H.penPath([[100, 250]]);
      await H.key('Escape');
      let s = H.shapes();
      H.check('the next click continues from the resumed end', s.length === 1 && H.nodeCount(s[0]) === 4 && H.close(H.nodesOf(s[0])[3].p, [100, 250]), H.J(s.map(H.nodeCount)));
      await H.click(100, 100);   // the start endpoint: resume at the start (the path reverses so the pen end is there)
      await H.penPath([[300, 100]]);
      await H.key('Escape');
      s = H.shapes();
      const n = H.nodesOf(s[0]);
      H.check('resuming at the start extends from the old start', n.length === 5 && H.close(n[4].p, [300, 100]) && H.close(n[0].p, [100, 250]), H.J(n.map(x => x.p)));
    } },
    { name: 'pen-join-two-open-paths', run: async () => {
      H.reset(); VT.setTool('pen');
      await H.penPath([[100, 100], [200, 100]]); await H.key('Escape');
      await H.penPath([[400, 300], [500, 300]]); await H.key('Escape');
      H.check('two open paths before joining', H.shapes().length === 2);
      await H.click(200, 100);            // resume A at its end
      const idA = VT.state().pen && VT.state().pen.sid;
      await H.click(400, 300);            // B's start endpoint: join
      const s = H.shapes();
      const n = s.length === 1 ? H.nodesOf(s[0]) : [];
      H.check('joined into one path, which keeps the resumed path id', s.length === 1 && s[0].id === idA, H.J(s.map(x => x.id)));
      H.check('joined path has the four points in order', n.length === 4 && H.close(n[0].p, [100, 100]) && H.close(n[1].p, [200, 100]) && H.close(n[2].p, [400, 300]) && H.close(n[3].p, [500, 300]), H.J(n.map(x => x.p)));
    } },
    { name: 'pen-backspace-removes-last-point', run: async () => {
      H.reset(); VT.setTool('pen');
      await H.penPath([[100, 100], [200, 100], [200, 200]]);
      await H.key('Backspace');
      H.check('backspace removes the last point while drawing', H.shapes().length === 1 && H.nodeCount(H.shapes()[0]) === 2, H.J(H.shapes().map(H.nodeCount)));
      await H.key('Backspace'); await H.key('Backspace');
      H.check('removing every point removes the empty path', H.shapes().length === 0, H.J(H.shapes().length));
    } },
    { name: 'pen-close-on-first-node', run: async () => {
      H.reset(); VT.setTool('pen');
      await H.penPath([[200, 200], [300, 200], [300, 300], [200, 300]], true);
      const s = H.shapes()[0];
      H.check('clicking the first node closes the path', !!s && s.subs[0].closed === true && H.nodeCount(s) === 4, H.J(s && s.subs[0].closed));
    } },
    { name: 'direct-alt-drag-pulls-handles-from-corner', run: async () => {
      H.reset(); VT.setTool('pen');
      await H.penPath([[200, 200], [300, 200], [300, 300]]); await H.key('Escape');
      VT.setTool('direct');
      await H.drag([300, 200], [320, 180], { alt: true, steps: 6 });
      const n = H.nodesOf(H.shapes()[0])[1];
      H.check('alt-drag on a corner anchor pulls symmetric handles', n.s === true && H.close(n.o, [320, 180]) && H.close(n.i, [280, 220]), H.J(n));
      await H.key('c');
      const m = H.nodesOf(H.shapes()[0])[1];
      H.check('C converts the smooth node back to a corner', m.s === false && H.close(m.i, m.p) && H.close(m.o, m.p), H.J(m));
    } },
    { name: 'direct-convert-corner-to-smooth-along-chord', run: async () => {
      H.reset(); VT.setTool('pen');
      await H.penPath([[200, 200], [300, 200], [400, 300]]); await H.key('Escape');
      VT.setTool('direct');
      await H.click(300, 200);
      await H.key('c');
      const n = H.nodesOf(H.shapes()[0])[1];
      const cross = (n.o[0] - n.p[0]) * 100 - (n.o[1] - n.p[1]) * 200;   // handle parallel to the chord prev->next (100,200)... (200,100) scaled
      H.check('C makes a corner smooth', n.s === true, H.J(n.s));
      H.check('outgoing handle points along the chord from previous to next node', Math.abs(cross) < 1.5 && Math.hypot(n.o[0] - n.p[0], n.o[1] - n.p[1]) > 10, H.J({ p: n.p, o: n.o, cross }));
    } },
    { name: 'direct-double-click-inserts-node-by-distance', run: async () => {
      H.reset(); VT.setTool('pen');
      await H.penPath([[200, 200], [400, 200]]); await H.key('Escape');
      VT.setTool('direct');
      await H.click(300, 204);            // select the segment (4 units off the line)
      await H.dbl(300, 204);              // double-click there: the node goes on the nearest point, not the event target
      const n = H.nodesOf(H.shapes()[0]);
      H.check('double-click adds a node on the segment', n.length === 3, H.J(n.map(x => x.p)));
      H.check('new node lies on the segment, next to the click', n.length === 3 && H.close(n[1].p, [300, 200], 1.0), H.J(n[1] && n[1].p));
    } },
    { name: 'direct-marquee-then-move-selected-nodes', run: async () => {
      H.reset(); VT.setTool('pen');
      await H.penPath([[200, 200], [300, 200], [300, 300]]); await H.key('Escape');
      await H.penPath([[400, 200], [500, 200], [500, 300]]); await H.key('Escape');
      VT.setTool('direct');
      await H.drag([180, 180], [520, 220], { steps: 8 });
      H.check('marquee selects the four nodes on y=200 across both paths', VT.state().nodes.length === 4, H.J(VT.state().nodes));
      await H.drag([300, 200], [320, 240], { steps: 8 });
      const [A, B] = H.shapes();
      H.check('dragging one selected node moves all selected nodes together', H.close(H.nodesOf(A)[0].p, [220, 240]) && H.close(H.nodesOf(A)[1].p, [320, 240]) && H.close(H.nodesOf(B)[0].p, [420, 240]) && H.close(H.nodesOf(B)[1].p, [520, 240]), H.J([H.nodesOf(A)[0].p, H.nodesOf(B)[1].p]));
      H.check('unselected nodes stay put', H.close(H.nodesOf(A)[2].p, [300, 300]) && H.close(H.nodesOf(B)[2].p, [500, 300]));
    } },
    { name: 'direct-split-and-join-commands', run: async () => {
      H.reset(); VT.setTool('pen');
      await H.penPath([[100, 100], [200, 100], [300, 100], [400, 100], [500, 100]]); await H.key('Escape');
      VT.setTool('direct');
      await H.click(300, 100);
      await H.key('x');
      const s = H.shapes()[0];
      H.check('split at an interior node makes two open subpaths', s.subs.length === 2 && s.subs[0].nodes.length === 3 && s.subs[1].nodes.length === 3 && !s.subs[0].closed && !s.subs[1].closed, H.J(s.subs.map(u => u.nodes.length)));
      VT.setTool('pen');
      await H.penPath([[100, 300], [200, 300]]); await H.key('Escape');
      await H.penPath([[600, 300], [700, 300]]); await H.key('Escape');
      VT.setTool('direct');
      await H.click(200, 300); await H.click(600, 300, { shift: true });   // the end of one open path, the start of another
      await H.key('j');
      const joined = H.shapes();
      const merged = joined.find(x => x.subs.length === 1 && H.nodeCount(x) === 3);   // the two endpoints become one junction node
      H.check('J joins two selected endpoints of different open paths into one path', joined.length === 2 && !!merged, H.J(joined.map(x => x.subs.map(u => u.nodes.length))));
      H.check('the junction sits at the midpoint (400,300), ends at 100,300 and 700,300', !!merged && H.close(H.nodesOf(merged)[0].p, [100, 300]) && H.close(H.nodesOf(merged)[1].p, [400, 300]) && H.close(H.nodesOf(merged)[2].p, [700, 300]), H.J(merged && H.nodesOf(merged).map(x => x.p)));
    } },
    { name: 'undo-redo-restores-exact-state', run: async () => {
      H.reset(); VT.setTool('pen');
      await H.penPath([[200, 200], [300, 200], [300, 300]]); await H.key('Escape');
      const d1 = H.J(VT.dump());
      VT.setTool('direct');
      await H.drag([200, 200], [215, 190], { steps: 5 });
      const d2 = H.J(VT.dump());
      H.check('the drag changed the drawing', d1 !== d2);
      await H.key('z', { ctrl: true });
      H.check('Ctrl+Z restores the state before the drag', H.J(VT.dump()) === d1);
      await H.key('z', { ctrl: true, shift: true });
      H.check('Ctrl+Shift+Z redoes the drag', H.J(VT.dump()) === d2);
      await H.key('z', { ctrl: true });
      await H.key('y', { ctrl: true });
      H.check('Ctrl+Y redoes too', H.J(VT.dump()) === d2);
    } },
    { name: 'select-marquee-and-arrow-nudge', run: async () => {
      H.reset(); VT.setTool('pen');
      await H.penPath([[200, 200], [300, 200], [300, 300]]); await H.key('Escape');
      VT.setTool('select');
      await H.drag([150, 150], [350, 350], { steps: 6 });
      H.check('marquee selects the path', VT.state().sel.length === 1, H.J(VT.state().sel));
      await H.key('ArrowRight', { shift: true });
      H.check('Shift+Right moves the selection by 10', H.close(H.nodesOf(H.shapes()[0])[0].p, [210, 200]), H.J(H.nodesOf(H.shapes()[0])[0].p));
    } },
    { name: 'select-scale-and-rotate-with-box-handles', run: async () => {
      H.reset(); VT.setTool('pen');
      await H.penPath([[200, 200], [300, 200], [300, 300], [200, 300]], true);
      VT.setTool('select');
      await H.drag([300, 300], [340, 340], { steps: 6 });   // south-east handle of the bounding box
      const p1 = H.nodesOf(H.shapes()[0]).map(n => n.p);
      H.check('dragging the corner handle scales from the opposite corner', H.close(p1[0], [200, 200], 0.1) && H.close(p1[2], [340, 340], 0.1), H.J(p1));
      await H.drag([270, 176], [364, 270], { steps: 8 });   // top handle: rotates 90 degrees about the centre (270,270)
      const p2 = H.nodesOf(H.shapes()[0]).map(n => n.p);
      H.check('dragging the rotate handle turns the shape about its centre', H.close(p2[0], [340, 200], 1.0), H.J(p2[0]));
    } },
    { name: 'inspector-numeric-fields-move-node-and-selection', run: async () => {
      H.reset(); VT.setTool('pen');
      await H.penPath([[200, 200], [300, 200], [300, 300]]); await H.key('Escape');
      VT.setTool('direct');
      await H.click(300, 200);
      H.setField('nx', 320);
      H.check('node X field moves the node exactly', H.close(H.nodesOf(H.shapes()[0])[1].p, [320, 200], 0.01), H.J(H.nodesOf(H.shapes()[0])[1].p));
      VT.setTool('select');
      await H.click(250, 250);            // empty: clears the selection
      await H.click(310, 250);            // on the segment from (320,200) to (300,300)
      H.setField('bx', 100);
      const xs = H.nodesOf(H.shapes()[0]).map(n => n.p[0]);
      H.check('X field moves the whole selection', Math.abs(Math.min(...xs) - 100) < 0.05, H.J(xs));
    } },
    { name: 'style-fields-apply-to-selection', run: async () => {
      H.reset(); VT.setTool('pen');
      await H.penPath([[200, 200], [300, 200], [300, 300]]); await H.key('Escape');
      VT.setTool('select');
      await H.click(250, 200);
      H.setField('stroke', '#ff0000'); H.setField('width', 3); H.setField('nofill', false); H.setField('fill', '#00ff00');
      const s = H.shapes()[0];
      H.check('stroke, width and fill applied', s.style.stroke === '#ff0000' && s.style.width === 3 && s.style.fill === '#00ff00', H.J(s.style));
      const el = document.querySelector('#inspector [data-f="opacity"]'); el.value = '40'; el.dispatchEvent(new Event('change', { bubbles: true }));
      H.check('opacity field 0..100 maps to 0..1', Math.abs(H.shapes()[0].style.opacity - 0.4) < 0.01, H.J(H.shapes()[0].style.opacity));
    } },
    { name: 'z-order-duplicate-delete-select-all', run: async () => {
      H.reset(); VT.setTool('pen');
      await H.penPath([[200, 200], [300, 200]]); await H.key('Escape');
      await H.penPath([[400, 200], [500, 200]]); await H.key('Escape');
      VT.setTool('select');
      await H.click(250, 200);            // the first path
      const first = H.shapes()[0].name;
      await H.key(']', { shift: true });  // to front
      const names = H.shapes().map(s => s.name);
      H.check('Shift+] brings the selected path to the front', names[names.length - 1] === first, H.J(names));
      await H.key('d', { ctrl: true });
      H.check('Ctrl+D duplicates the selection', H.shapes().length === 3, H.J(H.shapes().length));
      await H.key('Delete');
      H.check('Delete removes the selected shapes', H.shapes().length === 2, H.J(H.shapes().length));
      await H.key('a', { ctrl: true });
      await H.key('Delete');
      H.check('Ctrl+A then Delete empties the drawing', H.shapes().length === 0, H.J(H.shapes().length));
      await H.key('z', { ctrl: true });
      H.check('undo brings the deleted paths back', H.shapes().length === 2, H.J(H.shapes().length));
    } },
    { name: 'layers-hide-lock-move-between', run: async () => {
      H.reset(); VT.setTool('pen');
      await H.penPath([[200, 200], [300, 200]]); await H.key('Escape');
      document.getElementById('addLayer').click();
      VT.setTool('pen');
      await H.penPath([[400, 400], [500, 400]]); await H.key('Escape');
      const d = VT.dump();
      H.check('two layers, one path on each', d.layers.length === 2 && d.layers[0].shapes.length === 1 && d.layers[1].shapes.length === 1, H.J(d.layers.map(l => l.shapes.length)));
      const rows = () => [...document.querySelectorAll('.lrow')];   // top layer first
      rows()[1].querySelector('[data-act=vis]').click();
      H.check('hiding a layer sets its visibility off', VT.dump().layers[0].visible === false, H.J(VT.dump().layers.map(l => l.visible)));
      VT.setTool('select');
      await H.click(250, 200);
      H.check('a hidden layer cannot be selected', VT.state().sel.length === 0, H.J(VT.state().sel));
      rows()[1].querySelector('[data-act=vis]').click();
      rows()[0].querySelector('[data-act=lock]').click();
      await H.click(450, 400);
      H.check('a locked layer cannot be selected', VT.state().sel.length === 0, H.J(VT.state().sel));
      rows()[0].querySelector('[data-act=lock]').click();
      await H.click(250, 200);
      const sel = document.querySelector('#inspector [data-f=layer]');
      H.check('the inspector offers a layer picker for the selection', !!sel);
      if (sel) { sel.value = VT.doc.layers[1].id; sel.dispatchEvent(new Event('change', { bubbles: true })); }
      H.check('a path moves to the other layer from the inspector', VT.dump().layers[1].shapes.length === 2 && VT.dump().layers[0].shapes.length === 0, H.J(VT.dump().layers.map(l => l.shapes.length)));
    } },
    { name: 'wheel-zoom-keeps-point-under-cursor-and-space-pan', run: async () => {
      H.reset();
      const [cx, cy] = VT.toClient(250, 250);
      const before = VT.toDoc(cx, cy);
      document.getElementById('svg').dispatchEvent(new WheelEvent('wheel', { deltaY: -240, clientX: cx, clientY: cy, bubbles: true, cancelable: true }));
      const after = VT.toDoc(cx, cy);
      H.check('wheel zoom keeps the document point under the cursor (within a quarter pixel)', H.close(before, after, 0.15), H.J([before, after]));
      H.check('wheel zoom changes the zoom readout', document.getElementById('zoom').textContent !== '100%', document.getElementById('zoom').textContent);
      VT.oneToOne();
      H.check('1:1 view reads 100%', document.getElementById('zoom').textContent === '100%', document.getElementById('zoom').textContent);
      const [sx, sy] = VT.toClient(300, 300);
      const p0 = VT.toDoc(sx, sy);
      document.body.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true, cancelable: true }));   // hold space
      H.pd(300, 300);
      H.pm(300, 300, { buttons: 1 });
      document.getElementById('svg').dispatchEvent(new PointerEvent('pointermove', { clientX: sx - 60, clientY: sy - 40, buttons: 1, pointerId: 1, bubbles: true }));
      window.dispatchEvent(new PointerEvent('pointerup', { clientX: sx - 60, clientY: sy - 40, pointerId: 1, bubbles: true }));
      document.body.dispatchEvent(new KeyboardEvent('keyup', { key: ' ', bubbles: true }));
      const p1 = VT.toDoc(sx, sy);
      H.check('space-drag pans the view with the pointer', Math.abs((p1[0] - p0[0]) - 60) < 1 && Math.abs((p1[1] - p0[1]) - 40) < 1, H.J([p0, p1]));
    } },
  ],
  refs_snap: [
    { name: 'paste-and-drop-add-reference-images', run: async () => {
      H.reset();
      const blob = await H.fixture();
      const dt = new DataTransfer(); dt.items.add(new File([blob], 'ring.png', { type: 'image/png' }));
      window.dispatchEvent(new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true }));
      await H.sleep(400);
      H.check('pasting an image adds a reference', VT.doc.refs.length === 1, H.J(VT.doc.refs.length));
      const dt2 = new DataTransfer(); dt2.items.add(new File([blob], 'second.png', { type: 'image/png' }));
      const [dx, dy] = VT.toClient(300, 300);
      document.getElementById('stage').dispatchEvent(new DragEvent('drop', { dataTransfer: dt2, clientX: dx, clientY: dy, bubbles: true, cancelable: true }));
      await H.sleep(400);
      H.check('dropping a second image keeps both (several allowed)', VT.doc.refs.length === 2, H.J(VT.doc.refs.map(r => r.name)));
    } },
    { name: 'reference-fields-opacity-lock', run: async () => {
      H.reset();
      await VT.addRefBlob(await H.fixture(), 'ring.png', [100, 100]);
      const ref = VT.doc.refs[VT.doc.refs.length - 1];
      H.setField('rx', 50); H.setField('ry', 60); H.setField('rrot', 15);
      H.check('reference X, Y and rotation fields apply', ref.x === 50 && ref.y === 60 && ref.rot === 15, H.J([ref.x, ref.y, ref.rot]));
      const op = document.querySelector('#inspector [data-f="ropacity"]'); op.value = '80'; op.dispatchEvent(new Event('change', { bubbles: true }));
      H.check('reference opacity field maps 0..100 to 0..1', Math.abs(ref.opacity - 0.8) < 0.01, H.J(ref.opacity));
      H.setField('rlock', true);
      const before = ref.x;
      await H.drag([200, 200], [260, 260], { steps: 4 });
      H.check('a locked reference cannot be dragged', VT.doc.refs[VT.doc.refs.length - 1].x === before, H.J([before, VT.doc.refs[VT.doc.refs.length - 1].x]));
      document.querySelector('.refrow [data-ract=lock]').click();   // unlock from the reference list (the drag above cleared the selection)
      await H.drag([200, 200], [260, 260], { steps: 4 });
      H.check('an unlocked reference is dragged by its body', Math.abs(VT.doc.refs[VT.doc.refs.length - 1].x - (before + 60)) < 1, H.J(VT.doc.refs[VT.doc.refs.length - 1].x));
    } },
    { name: 'snap-to-dark-line-ring', run: async () => {
      H.reset();
      await VT.addRefBlob(await H.fixture(), 'ring.png', [100, 100]);   // a 200 x 200 picture, top-left at (0,0)
      const ref = VT.doc.refs[VT.doc.refs.length - 1];
      H.check('the ring picture sits at 0,0 at 1 unit per pixel', ref.x === 0 && ref.y === 0 && ref.w === 200, H.J([ref.x, ref.y, ref.w]));
      const N = 24, R = 66, pts = [];
      for (let k = 0; k < N; k++) { const a = 2 * Math.PI * k / N; pts.push([100 + R * Math.cos(a), 100 + R * Math.sin(a)]); }
      VT.setTool('pen');
      await H.penPath(pts, true);
      VT.setTool('select');
      const err = s => { const a = H.nodesOf(s).map(n => Math.abs(Math.hypot(n.p[0] - 100, n.p[1] - 100) - 60)); return a.reduce((x, y) => x + y, 0) / a.length; };
      const before = err(H.shapes()[0]);
      H.check('rough circle starts about 6 units off the line', before > 5 && before < 7, before.toFixed(2));
      await H.key('n');   // snap with the default radius
      await H.sleep(400);
      const s = H.shapes()[0], after = err(s);
      const worst = Math.max(...H.nodesOf(s).map(n => Math.abs(Math.hypot(n.p[0] - 100, n.p[1] - 100) - 60)));
      H.check('snap moves the path onto the ring (mean error under 1.2)', after < 1.2, after.toFixed(3));
      H.check('snap keeps every anchor within 2.5 of the ring', worst < 2.5, worst.toFixed(3));
      H.check('snap result stays a closed path', s.subs[0].closed === true, H.J(s.subs[0].closed));
      await H.key('z', { ctrl: true });
      H.check('snap is undoable', Math.abs(err(H.shapes()[0]) - before) < 0.05, err(H.shapes()[0]).toFixed(3));
    } },
    { name: 'snap-radius-field-is-respected', run: async () => {
      H.reset();
      await VT.addRefBlob(await H.fixture(), 'ring.png', [100, 100]);
      const N = 24, R = 66, pts = [];
      for (let k = 0; k < N; k++) { const a = 2 * Math.PI * k / N; pts.push([100 + R * Math.cos(a), 100 + R * Math.sin(a)]); }
      VT.setTool('pen'); await H.penPath(pts, true); VT.setTool('select');
      H.setField('radius', 2);
      document.querySelector('#inspector [data-act="snap"]').click();
      await H.sleep(400);
      const s = H.shapes()[0];
      const mean = H.nodesOf(s).map(n => Math.abs(Math.hypot(n.p[0] - 100, n.p[1] - 100) - 60)).reduce((a, b) => a + b, 0) / H.nodesOf(s).length;
      H.check('a search radius of 2 cannot reach a line 6 units away', mean > 3, mean.toFixed(2));
    } },
    { name: 'fit-view-frames-a-lone-reference', run: async () => {
      H.reset();
      await VT.addRefBlob(await H.fixture(), 'ring.png', [100, 100]);
      VT.fit();
      const r = document.getElementById('svg').getBoundingClientRect();
      const a = VT.toClient(0, 0), b = VT.toClient(200, 200);
      const inside = p => p[0] >= r.left && p[0] <= r.right && p[1] >= r.top && p[1] <= r.bottom;
      H.check('fit with only a reference frames the whole picture', inside(a) && inside(b), H.J([a, b]));
    } },
    { name: 'smooth-path-refit-reduces-nodes', run: async () => {
      H.reset(); VT.setTool('pen');
      const pts = [];
      for (let k = 0; k < 40; k++) { const a = 2 * Math.PI * k / 40; pts.push([300 + 80 * Math.cos(a), 300 + 80 * Math.sin(a)]); }
      await H.penPath(pts, true);
      const before = H.nodeCount(H.shapes()[0]);
      await H.key('m');
      const n = H.nodesOf(H.shapes()[0]);
      const worst = Math.max(...n.map(x => Math.abs(Math.hypot(x.p[0] - 300, x.p[1] - 300) - 80)));
      H.check('smooth path reduces 40 corner nodes to 16 or fewer', n.length < before && n.length <= 16, H.J({ before, after: n.length }));
      H.check('smoothed anchors stay on the circle (within 1 unit)', worst < 1.0, worst.toFixed(3));
    } },
  ],
  io: [
    { name: 'svg-export-import-round-trip', run: async () => {
      H.reset(); VT.setTool('pen');
      await H.penPath([[200, 150], [300, 150], [300, 250, 330, 250], [400, 250]]); await H.key('Escape');
      await H.penPath([[500, 400], [600, 400, 620, 440]]); await H.key('Escape');
      const orig = VT.dump().layers.flatMap(L => L.shapes);
      const text = VT.exportSVG();
      H.check('export is an SVG with one path per shape and a viewBox', text.startsWith('<?xml') && (text.match(/<path /g) || []).length === 2 && /viewBox="/.test(text), text.slice(0, 160));
      const total = VT.importSVG(text);
      const added = VT.dump().layers.flatMap(L => L.shapes).slice(orig.length);
      H.check('import reads back both paths', total === 2 && added.length === 2, H.J({ total, n: added.length }));
      /* SVG path data has no place for the handles of an open path's end nodes (no segment uses them), so those two are not compared */
      const same = added.every((s, k) => s.subs[0].nodes.length === orig[k].subs[0].nodes.length && s.subs[0].nodes.every((n, j) => {
        const o = orig[k].subs[0].nodes[j], last = s.subs[0].nodes.length - 1;
        return H.close(n.p, o.p, 0.01) && (j === 0 || H.close(n.i, o.i, 0.01)) && (j === last || H.close(n.o, o.o, 0.01));
      }));
      H.check('round trip keeps every anchor and every handle that shapes a curve (0.01)', same, H.J(added.map(s => s.subs[0].nodes.map(n => n.p))));
      H.check('round trip keeps the stroke style', added[0].style.stroke === orig[0].style.stroke && added[0].style.width === orig[0].style.width, H.J(added[0].style));
    } },
    { name: 'svg-import-relative-commands-arcs-transforms', run: async () => {
      H.reset();
      const svgText = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200"><g transform="translate(100 0)"><path d="M10 10 c 20 0 20 20 0 20 s 0 20 -20 20 q 10 -10 20 0 t 10 0 a 10 10 0 0 1 20 0 z" stroke="#123456" fill="none" stroke-width="2"/></g><rect x="5" y="5" width="20" height="10" fill="#abcdef" stroke="none"/><circle cx="50" cy="50" r="10" stroke="#000000"/></svg>';
      const n = VT.importSVG(svgText);
      const shapes = VT.dump().layers.flatMap(L => L.shapes);
      H.check('importer finds the path, rect and circle', n === 3 && shapes.length === 3, H.J(n));
      const p = shapes[0];
      H.check('group transform is applied (x + 100)', H.close(p.subs[0].nodes[0].p, [110, 10]), H.J(p.subs[0].nodes[0].p));
      H.check('relative, smooth and arc commands land where they should (arc end at 140,50)', p.subs[0].nodes.some(x => H.close(x.p, [140, 50], 0.05)), H.J(p.subs[0].nodes.map(x => x.p)));
      H.check('the z closes the path', p.subs[0].closed === true);
      H.check('rect and circle are closed paths', shapes[1].subs[0].closed === true && shapes[2].subs[0].closed === true);
      H.check('fill none becomes null; stroke kept as hex', p.style.fill === null && p.style.stroke === '#123456', H.J(p.style));
      let threw = false; try { VT.importSVG('<html></html>'); } catch (e) { threw = true; }
      H.check('a non-SVG file is refused', threw);
    } },
    { name: 'json-export-and-load-round-trip', run: async () => {
      H.reset(); VT.setTool('pen');
      await H.penPath([[100, 100], [200, 100], [200, 200]]); await H.key('Escape');
      const text = H.J(VT.exportDoc());
      const before = H.J(VT.dump());
      VT.loadDocument(text);
      H.check('JSON export and load restore the drawing', H.J(VT.dump()) === before);
    } },
    { name: 'server-save-then-open-project', run: async () => {
      H.reset(); VT.setTool('pen');
      await H.penPath([[100, 100], [200, 100], [200, 200]]); await H.key('Escape');
      const name = 'test-run-save';
      const input = document.getElementById('docName');
      input.value = name; input.dispatchEvent(new Event('change', { bubbles: true }));
      await H.key('s', { ctrl: true });
      await H.sleep(700);
      const list = await (await fetch('api/projects', { cache: 'no-store' })).json();
      H.check('Ctrl+S saves to the server projects list', list.some(p => p.name === name), H.J(list.map(p => p.name)));
      const got = await (await fetch('api/project?name=' + encodeURIComponent(name), { cache: 'no-store' })).json();
      H.check('the saved file holds the drawing', got.layers[0].shapes.length === 1 && got.name === name, H.J(got.name));
      VT.loadDocument(H.J({ name: 'other', layers: [{ id: 'X', name: 'L', shapes: [] }], refs: [] }));
      document.getElementById('openBtn').click();
      await H.sleep(400);
      const item = document.querySelector(`[data-proj="${name}"]`);
      H.check('Open lists the saved project', !!item);
      if (item) item.click();
      await H.sleep(500);
      H.check('opening it restores the drawing and name', H.shapes().length === 1 && VT.doc.name === name, H.J(VT.doc.name));
      document.getElementById('openClose').click();
    } },
    { name: 'default-style-none-checkbox-toggles-fill', run: async () => {
      H.reset(); VT.setTool('select');
      const cb = document.querySelector('#inspector [data-d=nofill]');
      if (!cb) throw new Error('no default fill checkbox shown');
      cb.checked = false; cb.dispatchEvent(new Event('change', { bubbles: true }));
      VT.setTool('pen');
      await H.penPath([[200, 200], [300, 200], [300, 300]]); await H.key('Escape');
      H.check('unchecking none in the defaults gives new paths a fill', H.shapes()[0].style.fill === '#7fd3ff', H.J(H.shapes()[0].style.fill));
      await H.key('Escape'); await H.key('Escape');   // clear the selection so the defaults show again
      const back = document.querySelector('#inspector [data-d=nofill]');
      back.checked = true; back.dispatchEvent(new Event('change', { bubbles: true }));   // restore the default: no fill
    } },
    { name: 'new-paths-use-tracing-defaults', run: async () => {
      H.reset(); VT.setTool('pen');
      await H.penPath([[200, 200], [300, 200]]); await H.key('Escape');
      const s = H.shapes()[0];
      H.check('a new path is a thin bright stroke with no fill, fully opaque', s.style.stroke === '#7fd3ff' && s.style.width === 1 && s.style.fill === null && s.style.opacity === 1, H.J(s.style));
    } },
  ],
  extras: [
    { name: 'copy-paste-offsets-the-copy', run: async () => {
      H.reset(); VT.setTool('pen');
      await H.penPath([[200, 200], [300, 200], [300, 300]]); await H.key('Escape');
      VT.setTool('select'); await H.click(250, 200);
      await H.key('c', { ctrl: true });
      await H.key('v', { ctrl: true });
      const s = H.shapes();
      H.check('Ctrl+V adds a copy of the selection', s.length === 2, H.J(s.length));
      H.check('the pasted copy is offset by 10 units', H.close(H.nodesOf(s[1])[0].p, [210, 210]), H.J(H.nodesOf(s[1])[0].p));
    } },
    { name: 'reverse-path-flips-node-order', run: async () => {
      H.reset(); VT.setTool('pen');
      await H.penPath([[200, 200], [300, 200], [300, 300]]); await H.key('Escape');
      VT.setTool('select'); await H.click(250, 200);
      document.querySelector('#inspector [data-act="rev"]').click();
      const n = H.nodesOf(H.shapes()[0]);
      H.check('Reverse makes the last node first', H.close(n[0].p, [300, 300]) && H.close(n[2].p, [200, 200]), H.J(n.map(x => x.p)));
    } },
    { name: 'alt-click-picks-the-shape-beneath', run: async () => {
      H.reset(); VT.setTool('pen');
      await H.penPath([[200, 200], [300, 200]]); await H.key('Escape');     // A, drawn first (below)
      await H.penPath([[230, 160], [270, 240]]); await H.key('Escape');   // B, on top, crossing A at (250,200); its box handles sit away from that point
      VT.setTool('select');
      await H.click(250, 200);
      const top = VT.state().sel[0];
      H.check('a plain click picks the topmost path', top === H.shapes()[1].id, H.J(VT.state().sel));
      await H.click(250, 200, { alt: true });
      H.check('Alt-click picks the path beneath', VT.state().sel[0] === H.shapes()[0].id, H.J(VT.state().sel));
    } },
    { name: 'hand-tool-pans-with-drag', run: async () => {
      H.reset(); VT.setTool('hand');
      const p0 = VT.toDoc(300, 300);
      H.pd(300, 300); H.pm(240, 260, { buttons: 1 }); H.pu(240, 260);
      await H.sleep(20);
      const p1 = VT.toDoc(300, 300);
      H.check('hand tool drag pans by the pointer movement', Math.abs((p1[0] - p0[0]) - 60) < 1 && Math.abs((p1[1] - p0[1]) - 40) < 1, H.J([p0, p1]));
    } },
    { name: 'layer-rename-and-delete-moves-paths-down', run: async () => {
      H.reset(); VT.setTool('pen');
      await H.penPath([[200, 200], [300, 200]]); await H.key('Escape');
      document.getElementById('addLayer').click();
      VT.setTool('pen');
      await H.penPath([[400, 400], [500, 400]]); await H.key('Escape');
      const top = () => document.querySelectorAll('.lrow')[0];
      const name = top().querySelector('input.lname');
      name.value = 'Top line'; name.dispatchEvent(new Event('change', { bubbles: true }));
      H.check('renaming a layer', VT.doc.layers[1].name === 'Top line', H.J(VT.doc.layers.map(L => L.name)));
      top().querySelector('[data-act=del]').click();
      H.check('deleting a layer keeps its paths (moved to the layer below)', VT.doc.layers.length === 1 && VT.doc.layers[0].shapes.length === 2, H.J(VT.doc.layers.map(L => L.shapes.length)));
    } },
    { name: 'delete-key-removes-selected-node-only', run: async () => {
      H.reset(); VT.setTool('pen');
      await H.penPath([[200, 200], [300, 200], [300, 300], [200, 300]]); await H.key('Escape');
      VT.setTool('direct'); await H.click(300, 200);
      await H.key('Delete');
      const s = H.shapes()[0];
      H.check('Delete removes just that node; the path stays open with three nodes', H.nodeCount(s) === 3 && s.subs[0].closed === false, H.J(s.subs.map(u => [u.nodes.length, u.closed])));
    } },
    { name: 'layer-move-up-reorders-the-stack', run: async () => {
      H.reset(); VT.setTool('pen');
      await H.penPath([[200, 200], [300, 200]]); await H.key('Escape');
      document.getElementById('addLayer').click();
      const before = VT.doc.layers.map(L => L.name);
      document.querySelectorAll('.lrow')[1].querySelector('[data-act=up]').click();   // Layer 1 is the lower row
      H.check('Move layer up swaps it with the layer above', H.J(VT.doc.layers.map(L => L.name)) === H.J([before[1], before[0]]), H.J(VT.doc.layers.map(L => L.name)));
    } },
    { name: 'reference-corner-handle-scales-and-top-handle-rotates', run: async () => {
      H.reset();
      await VT.addRefBlob(await H.fixture(), 'ring.png', [200, 200]);   // 200 x 200 at (100,100), selected
      await H.drag([300, 300], [340, 340], { steps: 6 });               // south-east corner
      const r = VT.doc.refs[0];
      H.check('dragging a reference corner scales it from the opposite corner', Math.abs(r.w - 240) < 0.5 && Math.abs(r.h - 240) < 0.5 && r.x === 100 && r.y === 100, H.J([r.x, r.y, r.w, r.h]));
      const c = [r.x + r.w / 2, r.y + r.h / 2];
      await H.drag([c[0], r.y - 24], [c[0] + (r.h / 2 + 24), c[1]], { steps: 8 });   // rotate handle: a quarter turn
      H.check('dragging the top handle rotates the reference about its centre', Math.abs(VT.doc.refs[0].rot - 90) < 1.5, H.J(VT.doc.refs[0].rot));
    } },
  ],
  filemode: [
    { name: 'plain-file-mode-autosaves-and-downloads', run: async () => {
      H.check('opened as a plain file: no server, file mode', VT.state().server === false, H.J(VT.state().server));
      H.reset(); VT.setTool('pen');
      await H.penPath([[200, 200], [300, 200]]); await H.key('Escape');
      await H.sleep(800);
      const raw = localStorage.getItem(VT.storageKey);
      H.check('an edit autosaves to localStorage', !!raw && JSON.parse(raw).layers[0].shapes.length === 1, raw ? 'bytes ' + raw.length : 'no autosave');
      let downloaded = null;
      const real = HTMLAnchorElement.prototype.click;
      HTMLAnchorElement.prototype.click = function () { downloaded = this.download; };
      try { await H.key('s', { ctrl: true }); await H.sleep(200); } finally { HTMLAnchorElement.prototype.click = real; }
      H.check('Save downloads the document as JSON', downloaded === 'test.json', String(downloaded));
    } },
  ],
};

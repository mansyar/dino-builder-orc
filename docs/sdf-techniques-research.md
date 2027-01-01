# Recent SDF techniques for high-quality geometry - research notes

Researched 2 January 2027 for the Dino Builder art pipeline (`orc make` / `carve`, `models/*.blood`).
Question: what do recent papers and production tools say about getting the best geometry quality out of signed
distance fields, and which of those ideas can we use now, which would need engine support?

Scope: geometry quality (silhouette, sharp vs soft features, resolution, meshing), not neural rendering of scenes.
Sources are linked at the end; the short version for our pipeline is in the last two sections.

## 1. What "good SDF geometry" means in 2026

Four separate problems are usually mixed together:

1. **The field itself** - how shapes are combined: hard booleans vs smooth blends, cut vs add, mirror/fold/repeat,
   warping/displacement of space, resolution of the field, exact vs approximate distance.
2. **The extraction** - turning the zero set into triangles: Marching Cubes (blobs, no sharp features),
   Dual Contouring (one vertex per cell, sharp edges from Hermite data), Dual Marching Cubes / Surface Nets
   (better topology, still soft), and the 2023-2026 improvements below.
3. **The surface detail** - what is geometry vs what is normal map / bump / paint (in our pipeline `dist` relief and
   baked pictures are "free" detail; triangles are spent on silhouette and creases).
4. **The material paint** - colour, roughness and edge/hollow shading evaluated at surface points from SDF
   properties (gradient normal, openness, raised edge), which is where most of the "looks sculpted" impression
   comes from at game triangle budgets.

## 2. Recent extraction papers (2022-2026)

| Work | Venue | Idea | Relevance to us |
|---|---|---|---|
| Neural Dual Contouring (Chen et al.) | SIGGRAPH 2022 | A learned DC that predicts vertex positions and edge crossings from SDF/voxel grids, preserving sharp features | Conceptual: DC vertex placement is what makes crisp edges; we use `orc make`'s built-in mesher and cannot change it from game code |
| Reach For the Spheres (Sellán et al.) | SIGGRAPH Asia 2023 | Each SDF sample is a sphere that must be tangent to the surface; gradient flow from an encapsulating mesh reconstructs sharp SDF features even from sparse samples | Explains why Mesh-to-SDF-to-Mesh loses corners; a possible engine mesher upgrade if we ever want CAD-like edges from coarse grids |
| FlexiCubes (Shen et al.) | SIGGRAPH 2023 | Adds per-cell interpolation weights, quad-split weights and deformation vectors to Dual Marching Cubes so the extracted mesh can be optimised end-to-end; better mesh quality and feature fidelity | State of the art for differentiable extraction; its open-source precondition for high-res work |
| SparseFlex (He et al.) | ICCV 2025 | Sparse voxel FlexiCubes reaching 1024^3, open surfaces and interiors; ~82% lower Chamfer, ~88% higher F-score in shape reconstruction vs prior work | Shows sparse surface-band storage makes very high effective resolution affordable; matches the "only mesh near the surface" idea of sparse grids |
| Dual Contouring of Signed Distance Data | SIGGRAPH 2026 | Solves a quadratic optimisation per cell using **only discretely sampled SDF values** (no gradients, no neural training), new state of the art for sharp-feature recovery at medium/high resolution | If `orc make`'s mesher is ever revisited, this is the cleanest drop-in upgrade: sampled grid -> sharp mesh, no training |
| Self-Supervised Dual Contouring (Sundararaman et al.) | CVPR 2024 | Self-supervised DC: losses measure distance/normal consistency between mesh and the input SDF grid; avoids QEF's self-intersections at sharp edges | Confirms classic QEF dual contouring can self-intersect on hard creases; a caution for over-relying on sharp booleans |
| Occupancy-Based Dual Contouring | SIGGRAPH Asia 2024 | DC for occupancy functions, few seconds | Less relevant (we have true SDFs) |
| Feature-preserving offset mesh generation from topology-adapted octrees | Computer Graphics Forum 2023 | Adaptive octree DC plus offset-aware remeshing for watertight offsets | Relevant only if we do shell/offset geometry |
| Non-linear sphere tracing for deformed SDFs | SIGGRAPH Asia 2019 | Correct sphere tracing for bent/twisted/displaced fields | Explains the "distortion costs exactness" rule practitioners repeat |

**Takeaway:** extraction research in 2023-2026 is largely about (a) sharp feature preservation (DC / tangency /
sampled-SDF DC) and (b) sparse, high-resolution structures (SparseFlex). Both matter more when shapes rely on hard
creases, thin plates and crisp cavities at low triangle budgets. For our 15k-tri body/head parts, crisp features come
mostly from how the field is authored (cuts, hard unions, blend radii scaled to part size, silhouette economics),
because the mesher is fixed inside `orc make`.

## 3. Production practice: what tools that ship SDF models actually do

### Womp (browser SDF modeler; docs checked Nov 2026)

- Models are an **ordered list of solids inside Areas**: Positive, Negative, Intersect, Stain; later objects act only
  on what came above them in the same Area.
- **Goop** = smooth union blend per object: none = hard crease, "a little" = crisp seam with a soft fillet, "a lot" =
  shapes flow together. Goop also rounds cuts (a gooped negative leaves a soft hollow instead of a sharp rim).
- **Rules from the docs:** blend amount depends on part size; too much dissolves small parts and makes rims swell;
  too little looks like stacked plates; objects in different Areas never blend (use separate areas for hard
  joints); build grooves and panel lines with cuts, not by stacking thin walls; check the join close up.
- Curves (chains of shapes with per-point size) for limbs, tubes, ropes.
- This is essentially the same set of decisions our `trex_kit.blood` makes by hand with `ts_j(..., k)` / `ts_cut(...)`.

### Chisel (SDF modeling in Blender, 2024-2026 docs)

- **Blend profiles:** Round, Sharp, Soft, Tight, Chamfer. All are variants of smooth min/max; chamfer joins with a
  straight slope, which is different from a fillet and reads as manufactured rather than melted.
- **Dual blends for emboss/engrave:** an outer blend radius where a stamp meets the host surface and an inner radius
  inside the stamp. Sharp logo with soft outer transition, or smooth recess with sharp inner edge.
- **Mirror blend** rounds the seam across the mirror plane; **Array smooth** fillets between repeated copies, turning
  a few copies into flowing forms or many into rippled surfaces; **Smooth modifier** sets a global floor radius.
- Good confirmation of our approach: folds (`carve.ring`) are smoothed arrays; blend width is a world-space distance.

### Dreams (Media Molecule, SIGGRAPH 2015 talk)

- Production proof that an edit list of SDF CSG operations can be evaluated into high-resolution voxel bricks, with
  mip-pyramids for LOD, and rendered with a hybrid of brick raymarching and splats ("Flecks") on PS4.
- Design lesson: the same SDF sculpt yields several LODs cheaply; surface detail beyond geometry becomes splats
  (their equivalent of our baked `dist` + paint).

### Clayxels (Unity)

- Real-time SDF primitives with compute-shader evaluation; **SmoothMesh** output for real-time meshes,
  **MicroVoxelSplats / PolySplats** render modes when no polygons are needed. Non-interactive containers behave like
  ordinary meshes. Confirms the split between sculpt-time field and runtime mesh.

### Houdini VDB workflows

- Displacing the **field** (offsetting the SDF value by noise) before meshing gives better results than displacing
  mesh vertices along normals: even displacement in all directions, no stretched triangles, no self-intersections,
  and overhangs appear naturally. Must widen the narrow-band voxel layers to the displacement amplitude.
- Practical rock recipe: Worley F2-F1 noise, strata slices, layered scales, chipped edges via voxel fracture.

### Other reference points

- **Reach For the Spheres / DC line** above: sampled-grid loss of corners is a meshing problem, not just a field
  problem.
- **Ollin "Sculpting with fields"** (Swift SDF library guide): smooth-min geometry, blend radius `k`, colors melt with
  the blend, distortions (twist/bend/displace/roughen) trade exact distance for look, so tracing steps must shrink.
- **Detwiler SDF reference**: an SDF atlas sampled in a texture can never store a corner - sampling rounds every sharp
  feature.

## 4. What this means for our `models/*.blood` (usable today, no engine change)

Our `orc make` shape trait already gives us the modern authoring loop; the research suggests concrete habits:

1. **Spend triangles on silhouette and big planes; spend `dist` on relief.** Baked normal relief (1 mm vinyl grain,
   belly bands, grooves) costs no triangles. Keep hard booleans / cuts for crisp reads (teeth, sclerotic plates,
   screw slots, claws) because the mesher rounds soft blends at low triangle counts.
2. **Blend radius scales with part size, and is chosen per join.** Use `carve.low` (hard union) where parts are
   separate objects (plates, teeth, bone ring), smin `k` of about 0.05-0.10 of the smaller part radius for organic
   joins (limbs to torso), and smax cuts with small `k` for seams (mouth line, cheek groove, screw slots).
3. **Dual blend thinking for embossed detail.** A raised feature (screw washer ring, eye socket rim, belly bands)
   looks better with a soft outer transition to the host and a sharper inner edge: blend the ring into the body with
   smin (0.012) and keep its own cross-section crisp (torus/ellipsoid).
4. **Folds and rings (`carve.ring`) for repeated features and animated-looking arrays.** The 12 sclerotic plates,
   the 12 mouth teeth and any scalloped ring are the smoothed-array trick from Chisel/Womp; fold position coordinates
   around the right axis (we fold the eye plane by passing `(right, along, up)` coordinates) so a single plate
   definition becomes a ring.
5. **Cut, don't stack, for grooves and panel lines.** Cheek groove, mouth line, nostrils and screw slots are all
   `smax(d, -cut)`. Stacked slivers give worse normals and more triangles.
6. **Keep a hard gap between "areas".** Separate parts (head vs body, body vs legs, plates vs skin) stay rigidly
   separated or overlap with small blends at the joint; that mirrors Womp's Areas and gives clean colour edges.
7. **Paint carries the "sculpted" feel.** `at.open` (cavity) and `at.edge` (raised edge) shading, plus directional
   light, are doing the work that AO maps do in film pipelines; continue to darken creases and lighten edges, and
   keep roughness varied (glossy eyes/iris, bone ring matte, vinyl body semi-matte).
8. **Avoid heavy domain warps on thin features.** Twists/bends/displacements break the distance property; when we
   shear or modulate the field, keep the amplitude small relative to features (our perlin/dent usage is in the
   sub-millimetre `dist` layer, which is safe).
9. **Resolution budget is per model, not global.** Valuable models (eyes, face, screw seats) can use 1024 pictures;
   the geometry grid is fixed by `--triangles`; detail that only shows at macro distance belongs in paint/dist.

## 5. What would need a change in `orc make` / carve (not done; flagged for later)

- **Sampled-SDF dual contouring (SIGGRAPH 2026)** or tangency-aware reconstruction for sharper creases from the same
  triangle budget: would make small hard parts (posterior teeth, plates, screw slots) crisper at 3k-9k triangles.
- **Sparse, surface-band refinement (SparseFlex idea)**: spend samples only near the zero set; would let small parts
  (eyes, sclerotic plates, screw threads) keep more triangles while large smooth bodies use fewer.
- **Split blend profiles (round/chamfer/dual radius)** in `carve.sdf_smin_cubic` style helpers: we can emulate
  chamfer by mixing min and smin or by cutting with a flat prism; engine-level profile helpers would be cleaner.
- **Auto-AO / curvature baking into `dist` or vertex paint** from the SDF gradient would move some of our hand-painted
  `at.open` work into the tool.

## 6. Applied example: the T-Rex eye rework (2 Jan 2027)

The same day's eye rework in `models/trex_kit.blood` is a small case study of these ideas:

- keyhole-orbit framing from palaeontology: brow ridge overhang, lacrimal boss in front, postorbital boss behind,
  subocular ridge below, cheek groove cut with `smax`;
- smoothed array of 12 bone plates via `carve.ring` around the optical axis; each plate is an ellipsoid with thin
  radial half (0.015), taller axial (0.0215) and wider tangential (0.023) half, blended into the orbital mound with
  smin 0.012 and painted bone with crease darkening from `at.open`;
- hard union of the eyeball sphere inside the ring so the socket rim stays crisp;
- iris/pupil/glints painted analytically from the eye basis (`right/up/look`), amber iris filling the opening, round
  pupil, two glints, glossy roughness;
- optical axis moved to ~27 degrees off straight ahead for ~55 degrees of binocular overlap, matching Stevens 2006.

See `docs/trex-resculpt.md` for the full T-Rex material and shots.

## Sources

- Stevens, K. A. (2006). Binocular vision in theropod dinosaurs. *Journal of Vertebrate Paleontology* 26(2), 321-330.
  DOI: https://doi.org/10.1671/0272-4634(2006)26[321:BVITD]2.0.CO;2
  Author page with method and images: https://ix.cs.uoregon.edu/~kent/paleontology/binocularVision/
- Witmer, L. M. & Ridgely, R. C. (2009). New insights into the brain, braincase, and ear region of tyrannosaurs.
  *The Anatomical Record*. https://anatomypubs.onlinelibrary.wiley.com/doi/10.1002/ar.20983
- Carr, T. D. et al. (2025). Observations on the skull of the type specimen of Tyrannosaurus rex Osborn, 1905.
  https://www.tandfonline.com/doi/full/10.1080/27669645.2025.2539638
- Molnar, R. E. (1998). On the orbit of theropod dinosaurs. https://arca.museus.ul.pt/ArcaSite/obj/gaia/MNHNL-0000786-MG-DOC-web.PDF
- Functional and ecomorphological evolution of orbit shape in mesozoic archosaurs (2022), *Communications Biology*.
  https://www.nature.com/articles/s42003-022-03706-0
- Torres, C. R. et al. (2021). Evolution of vision and hearing modalities in theropod dinosaurs, *Science*.
  https://www.science.org/doi/10.1126/science.abe7941
- Orbits/eye size: Orbit size and estimated eye size in dinosaurs... (2023), *JVP*.
  https://www.tandfonline.com/doi/full/10.1080/02724634.2023.2295518
- Self-Supervised Dual Contouring (Sundararaman et al., CVPR 2024). https://openaccess.thecvf.com/content/CVPR2024/papers/Sundararaman_Self-Supervised_Dual_Contouring_CVPR_2024_paper.pdf
- Reach For the Spheres: Tangency-aware surface reconstruction of SDFs (SIGGRAPH Asia 2023). https://arxiv.org/abs/2308.09813
- Neural Dual Contouring (Chen et al., SIGGRAPH 2022). https://dl.acm.org/doi/abs/10.1145/3528223.3530108
- Dual Contouring of Signed Distance Data (SIGGRAPH 2026). https://dl.acm.org/doi/10.1145/3799902.3811116
- Flexible Isosurface Extraction for Gradient-Based Mesh Optimization - FlexiCubes (SIGGRAPH 2023). https://dl.acm.org/doi/10.1145/3592430 and https://research.nvidia.com/labs/toronto-ai/flexicubes/
- SparseFlex: High-Resolution and Arbitrary-Topology 3D Shape Modeling (ICCV 2025). https://arxiv.org/abs/2503.21732
- Occupancy-Based Dual Contouring (SIGGRAPH Asia 2024). https://dl.acm.org/doi/fullHtml/10.1145/3680528.3687581
- Womp docs: How Womp builds a model. https://womp.com/docs/make/how-womp-builds/
- Womp docs: Shapes and Goop. https://womp.com/docs/make/shapes-and-goop/
- Chisel docs: Blending. https://chisel.ezelar.com/v4-1/rounding-and-blending/blending
- Chisel docs: Implicit modeling. https://chisel.ezelar.com/v5/getting-started/implicit-modeling
- Dreams (Media Molecule): Learning from failure (SIGGRAPH 2015 Advances in Real-Time Rendering). https://www.advances.realtimerendering.com/s2015/AlexEvans_SIGGRAPH-2015-sml.pdf
- Clayxels documentation. https://www.clayxels.com/uploads/4/7/2/7/47277855/clayxels_documentation.pdf
- Creating procedural game assets with Houdini, Part 2 (SDF VDB displacement). https://www.rendereverything.com/game_assets_with_houdini_2/
- Ollin guide: Sculpting with fields. https://ollin.art/guide/33-sculptingwithfields.html
- Andrew Detwiler, SDF reference. https://andrewdetwiler.com/sdf/
- Neuralangelo (CVPR 2023) and NeuRodin (NeurIPS 2024) are about reconstructing neural SDFs from images; noted but not
  directly used in our procedural pipeline.

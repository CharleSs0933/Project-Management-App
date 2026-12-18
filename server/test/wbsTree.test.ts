import { buildTree, descendantIds, flatten } from "../src/domain/wbsTree";

const nodes = [
  { id: 5, parentId: null, position: 1, name: "B" },
  { id: 1, parentId: null, position: 0, name: "A" },
  { id: 3, parentId: 1, position: 1, name: "A2" },
  { id: 2, parentId: 1, position: 0, name: "A1" },
  { id: 4, parentId: 3, position: 0, name: "A2a" },
];

it("buildTree đánh mã theo vị trí, sắp anh em theo position", () => {
  const tree = buildTree(nodes);
  expect(tree.map((n) => [n.code, n.name])).toEqual([["1", "A"], ["2", "B"]]);
  expect(tree[0].children.map((n) => [n.code, n.name, n.depth])).toEqual([["1.1", "A1", 1], ["1.2", "A2", 1]]);
  expect(tree[0].children[1].children[0]).toMatchObject({ code: "1.2.1", name: "A2a", depth: 2 });
});

it("flatten duyệt theo chiều sâu", () => {
  expect(flatten(buildTree(nodes)).map((n) => n.code)).toEqual(["1", "1.1", "1.2", "1.2.1", "2"]);
});

it("descendantIds trả mọi con cháu", () => {
  expect(descendantIds(nodes, 1).sort()).toEqual([2, 3, 4]);
  expect(descendantIds(nodes, 4)).toEqual([]);
});

it("position trùng thì sắp theo id", () => {
  const t = buildTree([
    { id: 9, parentId: null, position: 0 },
    { id: 7, parentId: null, position: 0 },
  ]);
  expect(t.map((n) => n.id)).toEqual([7, 9]);
});

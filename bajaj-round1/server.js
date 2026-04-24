const express = require('express');
const cors = require('cors');

const app = express();
const PORT = 3000;
const USER_ID = 'pravithsriram_23052005';
const EMAIL_ID = 'ps3513@srmist.edu.in';
const COLLEGE_ROLL_NUMBER = 'RA2311026020001';


app.use(cors());
app.use(express.json());

app.get('/', (req, res) => {
  console.log('[GET /] Request received');
  return res.send('API is running');
});


app.post('/bfhl', (req, res) => {
  const { data } = req.body;

  if (!Array.isArray(data)) {
    return res.status(400).json({
      user_id: USER_ID,
      email_id: EMAIL_ID,
      college_roll_number: COLLEGE_ROLL_NUMBER,
      hierarchies: [],
      invalid_entries: ['data must be an array'],
      duplicate_edges: [],
      summary: {
        total_trees: 0,
        total_cycles: 0,
        largest_tree_root: null
      }
    });
  }

  const invalid_entries = [];
  const duplicate_edges = [];
  const valid_edges = [];

  const seenValidEdges = new Set();
  const seenDuplicateEdges = new Set();
  const edgePattern = /^[A-Z]->[A-Z]$/;

  for (const rawEntry of data) {
    const entry = String(rawEntry).trim();

    
    if (!edgePattern.test(entry)) {
      invalid_entries.push(entry);
      continue;
    }

    
    const from = entry[0];
    const to = entry[3];

    if (from === to) {
      invalid_entries.push(entry);
      continue;
    }

    
    if (seenValidEdges.has(entry)) {
      if (!seenDuplicateEdges.has(entry)) {
        duplicate_edges.push(entry);
        seenDuplicateEdges.add(entry);
      }
      continue;
    }

    seenValidEdges.add(entry);
    valid_edges.push(entry);
  }


  const graph = {};
  const allNodes = new Set();
  const childNodes = new Set();

  for (const edge of valid_edges) {
    const from = edge[0];
    const to = edge[3];

    if (!graph[from]) {
      graph[from] = [];
    }
    graph[from].push(to);

    allNodes.add(from);
    allNodes.add(to);
    childNodes.add(to);
  }


  for (const node of allNodes) {
    if (!graph[node]) {
      graph[node] = [];
    }
  }

  
  let roots = [...allNodes].filter((node) => !childNodes.has(node)).sort();

  // If no root exists (cycle-only case), use lexicographically smallest node.
  if (roots.length === 0 && allNodes.size > 0) {
    roots = [[...allNodes].sort()[0]];
  }

  const hierarchies = [];

  const buildTreeWithDepth = (node, pathSet) => {
    if (pathSet.has(node)) {
      return { cycle: true, tree: {}, depth: 0 };
    }

    const nextPathSet = new Set(pathSet);
    nextPathSet.add(node);

    const children = graph[node] || [];
    const subtree = {};
    let maxChildDepth = 0;

    for (const child of children) {
      const childResult = buildTreeWithDepth(child, nextPathSet);

      if (childResult.cycle) {
        return { cycle: true, tree: {}, depth: 0 };
      }

      subtree[child] = childResult.tree;
      if (childResult.depth > maxChildDepth) {
        maxChildDepth = childResult.depth;
      }
    }

    return {
      cycle: false,
      tree: subtree,
      depth: 1 + maxChildDepth
    };
  };

  const assignedNodes = new Set();

  const collectReachableNodes = (startNode) => {
    const visited = new Set();
    const stack = [startNode];

    while (stack.length > 0) {
      const current = stack.pop();
      if (visited.has(current)) {
        continue;
      }

      visited.add(current);
      const children = graph[current] || [];
      for (const child of children) {
        if (!visited.has(child)) {
          stack.push(child);
        }
      }
    }

    return visited;
  };

  const remainingNodes = [...allNodes].filter((node) => !roots.includes(node)).sort();
  const hierarchyStartNodes = [...roots, ...remainingNodes];

  for (const root of hierarchyStartNodes) {
    if (assignedNodes.has(root)) {
      continue;
    }

    const result = buildTreeWithDepth(root, new Set());
    const reachableNodes = collectReachableNodes(root);

    for (const node of reachableNodes) {
      assignedNodes.add(node);
    }

    if (result.cycle) {
      hierarchies.push({
        root,
        tree: {},
        has_cycle: true
      });
      continue;
    }

    hierarchies.push({
      root,
      tree: { [root]: result.tree },
      depth: result.depth
    });
  }

  const nonCyclicHierarchies = hierarchies.filter((item) => !item.has_cycle);
  const cyclicHierarchies = hierarchies.filter((item) => item.has_cycle);

  let largest_tree_root = null;
  for (const item of nonCyclicHierarchies) {
    if (
      largest_tree_root === null ||
      item.depth > largest_tree_root.depth ||
      (item.depth === largest_tree_root.depth && item.root < largest_tree_root.root)
    ) {
      largest_tree_root = { root: item.root, depth: item.depth };
    }
  }

  return res.json({
    user_id: USER_ID,
    email_id: EMAIL_ID,
    college_roll_number: COLLEGE_ROLL_NUMBER,
    hierarchies,
    invalid_entries,
    duplicate_edges,
    summary: {
      total_trees: nonCyclicHierarchies.length,
      total_cycles: cyclicHierarchies.length,
      largest_tree_root: largest_tree_root ? largest_tree_root.root : null
    }
  });
});

app.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT}`);
  console.log(`[Startup] File: ${__filename}`);
  console.log(`[Startup] Working directory: ${process.cwd()}`);
});

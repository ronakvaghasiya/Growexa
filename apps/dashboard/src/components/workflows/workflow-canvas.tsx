"use client";

import { useState } from "react";
import { Badge, Button, Input } from "@growexa/ui";
import {
  emptyGraph,
  type WorkflowGraph,
  type WorkflowNode,
  type WorkflowNodeType,
} from "@/lib/workflows/schema";
import { runSimulationAction, saveWorkflowDraftAction } from "@/lib/workflows/workflow-actions";

const PALETTE: Array<{ type: WorkflowNodeType; label: string }> = [
  { type: "trigger_wa_inbound", label: "WA inbound" },
  { type: "trigger_ig_comment", label: "IG comment" },
  { type: "trigger_ig_dm", label: "IG DM" },
  { type: "condition_keyword", label: "Keyword" },
  { type: "action_reply_template", label: "Reply" },
  { type: "action_set_handover", label: "Handover" },
  { type: "action_tag_lead", label: "Tag lead" },
  { type: "end", label: "End" },
];

type Props = {
  workflowId?: string | null;
  initialName?: string;
  initialGraph?: WorkflowGraph;
};

export function WorkflowCanvas({ workflowId, initialName, initialGraph }: Props) {
  const [name, setName] = useState(initialName ?? "Simulated workflow");
  const [graph, setGraph] = useState<WorkflowGraph>(initialGraph ?? emptyGraph());
  const [selectedId, setSelectedId] = useState<string | null>(graph.nodes[0]?.id ?? null);
  const [dragId, setDragId] = useState<string | null>(null);

  const selected = graph.nodes.find((n) => n.id === selectedId) ?? null;

  function addNode(type: WorkflowNodeType, label: string) {
    const id = `${type}-${crypto.randomUUID().slice(0, 8)}`;
    const node: WorkflowNode = {
      id,
      type,
      label,
      x: 80 + graph.nodes.length * 24,
      y: 80 + (graph.nodes.length % 4) * 56,
      config:
        type === "action_reply_template"
          ? { body: "Thanks — this is a simulated Growexa reply." }
          : type === "condition_keyword"
            ? { keyword: "hello" }
            : {},
    };
    setGraph((g) => ({ ...g, nodes: [...g.nodes, node] }));
    setSelectedId(id);
  }

  function updateSelected(patch: Partial<WorkflowNode>) {
    if (!selected) return;
    setGraph((g) => ({
      ...g,
      nodes: g.nodes.map((n) => (n.id === selected.id ? { ...n, ...patch } : n)),
    }));
  }

  function connectTo(toId: string) {
    if (!selected || selected.id === toId) return;
    const id = `e-${crypto.randomUUID().slice(0, 8)}`;
    setGraph((g) => ({
      ...g,
      edges: [...g.edges.filter((e) => e.from !== selected.id), { id, from: selected.id, to: toId }],
    }));
  }

  function onPointerMove(e: React.PointerEvent<HTMLDivElement>) {
    if (!dragId) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left - 60;
    const y = e.clientY - rect.top - 20;
    setGraph((g) => ({
      ...g,
      nodes: g.nodes.map((n) => (n.id === dragId ? { ...n, x: Math.max(8, x), y: Math.max(8, y) } : n)),
    }));
  }

  const graphJson = JSON.stringify(graph);

  return (
    <div className="grid gap-4 lg:grid-cols-[11rem_1fr_16rem]">
      <aside className="space-y-2 rounded-lg border border-border p-3">
        <p className="text-xs font-medium uppercase tracking-wide text-ink-muted">Palette</p>
        {PALETTE.map((p) => (
          <button
            key={p.type}
            type="button"
            className="block w-full rounded-md border border-border px-2 py-1.5 text-left text-sm hover:bg-surface-muted"
            onClick={() => addNode(p.type, p.label)}
          >
            {p.label}
          </button>
        ))}
        <Badge variant="warning">Simulated — local only</Badge>
      </aside>

      <div
        className="relative min-h-[28rem] overflow-hidden rounded-lg border border-border bg-[radial-gradient(circle_at_1px_1px,rgba(15,23,42,0.08)_1px,transparent_0)] [background-size:16px_16px]"
        onPointerMove={onPointerMove}
        onPointerUp={() => setDragId(null)}
        onPointerLeave={() => setDragId(null)}
      >
        <svg className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden>
          {graph.edges.map((e) => {
            const from = graph.nodes.find((n) => n.id === e.from);
            const to = graph.nodes.find((n) => n.id === e.to);
            if (!from || !to) return null;
            return (
              <line
                key={e.id}
                x1={from.x + 60}
                y1={from.y + 20}
                x2={to.x + 60}
                y2={to.y + 20}
                stroke="currentColor"
                className="text-brand"
                strokeWidth={2}
              />
            );
          })}
        </svg>
        {graph.nodes.map((n) => (
          <button
            key={n.id}
            type="button"
            className={`absolute w-[7.5rem] rounded-md border px-2 py-2 text-left text-xs shadow-sm ${
              selectedId === n.id ? "border-brand bg-brand/10" : "border-border bg-surface"
            }`}
            style={{ left: n.x, top: n.y }}
            onPointerDown={(e) => {
              e.preventDefault();
              setDragId(n.id);
              setSelectedId(n.id);
            }}
            onClick={() => {
              if (selectedId && selectedId !== n.id) connectTo(n.id);
            }}
          >
            <div className="font-medium">{n.label}</div>
            <div className="text-ink-muted">{n.type.replaceAll("_", " ")}</div>
          </button>
        ))}
      </div>

      <aside className="space-y-3 rounded-lg border border-border p-3">
        <p className="text-xs font-medium uppercase tracking-wide text-ink-muted">Inspector</p>
        <Input
          value={name}
          onChange={(e) => setName(e.target.value)}
          aria-label="Workflow name"
          placeholder="Workflow name"
        />
        {selected ? (
          <div className="space-y-2">
            <Input
              value={selected.label}
              onChange={(e) => updateSelected({ label: e.target.value })}
              aria-label="Node label"
            />
            {selected.type === "action_reply_template" || selected.type === "condition_keyword" ? (
              <Input
                value={String(
                  selected.type === "condition_keyword"
                    ? (selected.config?.keyword ?? "")
                    : (selected.config?.body ?? ""),
                )}
                onChange={(e) =>
                  updateSelected({
                    config: {
                      ...selected.config,
                      ...(selected.type === "condition_keyword"
                        ? { keyword: e.target.value }
                        : { body: e.target.value }),
                    },
                  })
                }
                aria-label={selected.type === "condition_keyword" ? "Keyword" : "Reply body"}
              />
            ) : null}
            <p className="text-xs text-ink-muted">
              Select a node, then click another to connect an edge.
            </p>
          </div>
        ) : (
          <p className="text-sm text-ink-muted">Select a node to edit.</p>
        )}

        <form action={saveWorkflowDraftAction} className="space-y-2">
          <input type="hidden" name="name" value={name} />
          <input type="hidden" name="graph" value={graphJson} />
          {workflowId ? <input type="hidden" name="workflowId" value={workflowId} /> : null}
          <Button type="submit" size="sm" className="w-full">
            Save draft
          </Button>
        </form>

        <form action={runSimulationAction} className="space-y-2 border-t border-border pt-3">
          <input type="hidden" name="graph" value={graphJson} />
          {workflowId ? <input type="hidden" name="workflowId" value={workflowId} /> : null}
          <select
            name="channel"
            className="w-full rounded-md border border-border bg-transparent px-2 py-1.5 text-sm"
            defaultValue="whatsapp"
            aria-label="Simulation channel"
          >
            <option value="whatsapp">WhatsApp (simulated)</option>
            <option value="instagram">Instagram (simulated)</option>
          </select>
          <Input name="externalUser" defaultValue="sim_user" aria-label="External user" />
          <Input name="text" defaultValue="hello" aria-label="Inbound text" />
          <Button type="submit" size="sm" variant="secondary" className="w-full">
            Run simulation
          </Button>
          <p className="text-xs text-ink-muted">
            Live Meta send stays blocked. Results land in the simulated inbox when enabled.
          </p>
        </form>
      </aside>
    </div>
  );
}

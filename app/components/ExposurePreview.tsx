"use client";
import { useState } from "react";
import { SlidersHorizontal, Radio } from "lucide-react";
import { changed, example, localPlan, roster } from "../lib/rehearsal";

export default function ExposurePreview() {
  const [exposure, setExposure] = useState(50);
  const plan = { ...localPlan(example), exposure };
  const count = roster.filter((person) => changed(person, plan)).length;
  return (
    <section
      className="exposure-preview"
      aria-label="Interactive rollout preview"
    >
      <div className="preview-title">
        <span>
          <Radio size={16} /> Exposure preview
        </span>
        <code>short_signup</code>
      </div>
      <div className="preview-scene" aria-hidden="true">
        <div className="map-aura" />
        <div className="slice slice-base" />
        <div className="slice slice-cohort" />
        <div className="slice slice-active">
          {roster.map((person) => (
            <i key={person.id} className={changed(person, plan) ? "lit" : ""} />
          ))}
        </div>
      </div>
      <div className="preview-controls">
        <label htmlFor="preview-exposure">
          <SlidersHorizontal size={14} /> Beta exposure
        </label>
        <output htmlFor="preview-exposure">{exposure}%</output>
        <input
          id="preview-exposure"
          type="range"
          min="0"
          max="100"
          value={exposure}
          onChange={(e) => setExposure(Number(e.target.value))}
        />
        <small aria-live="polite">
          <b />
          {count} of {roster.length} sample identities receive the feature
        </small>
      </div>
    </section>
  );
}

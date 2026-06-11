import type { DomainStory } from "../DomainStoryEngine";

export const BRAND_IDENTITY_STORY: DomainStory = {
  domain: "Brand Identity",
  color: "#00C8FF",
  acts: {
    why: {
      text: "Everything starts here.",
      desc: "No identity, no direction.",
      chaosIcons: ["MessageSquare", "Palette", "Users", "Target", "Compass", "Quote"],
      orderIcons: [
        { icon: "MessageSquare", label: "Voice" },
        { icon: "Compass", label: "Position" },
        { icon: "Users", label: "Audience" },
        { icon: "Palette", label: "Style" },
      ],
    },
    impact: {
      text: "This domain seeds every other.",
      desc: "No department activates without Brand Identity first.",
      hub: "Fingerprint",
      spokes: [
        { icon: "Palette", color: "#06B6D4", label: "Visual" },
        { icon: "Megaphone", color: "#22C55E", label: "Marketing" },
        { icon: "FileText", color: "#F59E0B", label: "Content" },
        { icon: "Package", color: "#3B82F6", label: "Product" },
      ],
      inputs: [
        { icon: "Search", color: "#8B5CF6", label: "Research" },
        { icon: "Users", color: "#A1A1AA", label: "Customer" },
      ],
    },
    journey: {
      text: "Six steps. Then new domains unlock.",
      desc: "Complete this to activate Social, Content, and Sales.",
      milestones: [
        { icon: "FileText", label: "Brief" },
        { icon: "MessageSquare", label: "Voice" },
        { icon: "Compass", label: "Position" },
        { icon: "Users", label: "Persona" },
        { icon: "Quote", label: "Message" },
        { icon: "Fingerprint", label: "System" },
      ],
    },
    responsibility: {
      text: "Clear boundaries.",
      desc: "What's yours. What's not.",
      owns: [
        { icon: "MessageSquare", label: "Voice" },
        { icon: "Compass", label: "Positioning" },
        { icon: "Users", label: "Personas" },
        { icon: "Quote", label: "Messaging" },
        { icon: "Shield", label: "Guidelines" },
      ],
      doesNot: [
        { icon: "Palette", label: "Visuals" },
        { icon: "Megaphone", label: "Campaigns" },
        { icon: "FileText", label: "Content" },
        { icon: "Package", label: "Product" },
      ],
    },
    intelligence: {
      text: "Always monitoring.",
      desc: "Drift, consistency, alignment.",
      orbitIcons: [
        { icon: "Activity", label: "Drift" },
        { icon: "ShieldCheck", label: "Compliance" },
        { icon: "Gauge", label: "Health" },
        { icon: "Crosshair", label: "Competitors" },
        { icon: "Lightbulb", label: "Suggestions" },
        { icon: "AlertTriangle", label: "Alerts" },
      ],
    },
    partnership: {
      text: "You decide. The domain executes.",
      desc: "Nothing ships without your approval.",
      userIcons: [
        { icon: "Crown", label: "Direction" },
        { icon: "Eye", label: "Review" },
        { icon: "ThumbsUp", label: "Approve" },
        { icon: "Compass", label: "Strategy" },
        { icon: "CheckSquare", label: "Decisions" },
      ],
      agentIcons: [
        { icon: "Wand", label: "Generate" },
        { icon: "Search", label: "Research" },
        { icon: "Activity", label: "Monitor" },
        { icon: "AlertTriangle", label: "Alert" },
        { icon: "Lightbulb", label: "Suggest" },
      ],
    },
    beginning: {
      text: "Start with a brief.",
      desc: "Name, audience, differentiator.",
    },
  },
};

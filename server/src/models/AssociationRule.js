import mongoose from "mongoose";

const associationRuleSchema = new mongoose.Schema(
  {
    ruleId: { type: String, required: true, unique: true, index: true },
    antecedentCodes: [{ type: String, index: true }],
    consequentCodes: [{ type: String }],
    antecedentNames: { type: String, required: true },
    consequentNames: { type: String, required: true },
    support: { type: Number, required: true },
    confidence: { type: Number, required: true },
    lift: { type: Number, required: true },
    leverage: { type: Number, default: 0 },
    conviction: { type: Number, default: 1 },
    ruleStrengthScore: { type: Number, default: 0 },
    estimatedCoOccurrences: { type: Number, default: 0 },
    predictedBundleRevenue: { type: Number, default: 0 },
    combinedBundleScore: { type: Number, default: 0 },
  },
  { timestamps: true }
);

export const AssociationRule = mongoose.model("AssociationRule", associationRuleSchema);

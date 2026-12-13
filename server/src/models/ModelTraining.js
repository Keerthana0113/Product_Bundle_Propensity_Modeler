import mongoose from "mongoose";

const modelTrainingSchema = new mongoose.Schema(
  {
    modelType: { type: String, required: true },
    targetVariable: { type: String, required: true },
    status: { type: String, enum: ["completed", "failed", "running"], default: "completed" },
    mae: { type: Number, default: 0 },
    mse: { type: Number, default: 0 },
    rmse: { type: Number, default: 0 },
    r2Score: { type: Number, default: 0 },
    trainSamples: { type: Number, default: 0 },
    testSamples: { type: Number, default: 0 },
    fpGrowthConfig: {
      minSupport: { type: Number, default: 0.01 },
      minConfidence: { type: Number, default: 0.25 },
      maxLen: { type: Number, default: 4 },
      frequentItemsetsCount: { type: Number, default: 0 },
      associationRulesCount: { type: Number, default: 0 },
    },
    coefficients: { type: Array, default: [] },
    trainedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
  },
  { timestamps: true }
);

export const ModelTraining = mongoose.model("ModelTraining", modelTrainingSchema);

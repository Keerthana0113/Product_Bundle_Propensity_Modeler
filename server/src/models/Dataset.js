import mongoose from "mongoose";

const datasetSchema = new mongoose.Schema(
  {
    fileName: { type: String, required: true },
    fileFormat: { type: String, required: true },
    rawRows: { type: Number, default: 0 },
    cleanedRows: { type: Number, default: 0 },
    columnCount: { type: Number, default: 0 },
    uniqueProducts: { type: Number, default: 0 },
    uniqueTransactions: { type: Number, default: 0 },
    uniqueCustomers: { type: Number, default: 0 },
    columnMapping: { type: mongoose.Schema.Types.Mixed, default: {} },
    edaSummary: { type: mongoose.Schema.Types.Mixed, default: {} },
    preprocessingSummary: { type: mongoose.Schema.Types.Mixed, default: {} },
    uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
  },
  { timestamps: true }
);

export const Dataset = mongoose.model("Dataset", datasetSchema);

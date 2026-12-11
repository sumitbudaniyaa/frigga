import mongoose, { type HydratedDocument, type Model, type Types } from 'mongoose';
import { STATUSES, type ApplicationStatus } from '../constants.js';

export interface IStatusHistoryEntry {
  status: ApplicationStatus;
  changedAt: Date;
}

export interface IApplication {
  user: Types.ObjectId;
  company: string;
  role: string;
  location?: string;
  jobUrl?: string;
  source?: string;
  salary?: string;
  status: ApplicationStatus;
  appliedDate?: Date;
  followUpDate?: Date;
  notes?: string;
  statusHistory: IStatusHistoryEntry[];
  createdAt: Date;
  updatedAt: Date;
}

export type ApplicationDocument = HydratedDocument<IApplication>;
type ApplicationModel = Model<IApplication>;

const statusHistoryEntrySchema = new mongoose.Schema<IStatusHistoryEntry>(
  {
    status: {
      type: String,
      enum: STATUSES,
      required: true,
    },
    changedAt: {
      type: Date,
      required: true,
      default: Date.now,
    },
  },
  { _id: false },
);

const applicationSchema = new mongoose.Schema<IApplication, ApplicationModel>(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    company: {
      type: String,
      required: [true, 'Company is required'],
      trim: true,
      maxlength: [150, 'Company must be at most 150 characters'],
    },
    role: {
      type: String,
      required: [true, 'Role is required'],
      trim: true,
      maxlength: [150, 'Role must be at most 150 characters'],
    },
    location: {
      type: String,
      trim: true,
      maxlength: [150, 'Location must be at most 150 characters'],
    },
    jobUrl: {
      type: String,
      trim: true,
      maxlength: [2000, 'Job URL must be at most 2000 characters'],
    },
    source: {
      type: String,
      trim: true,
      maxlength: [100, 'Source must be at most 100 characters'],
    },
    salary: {
      type: String,
      trim: true,
      maxlength: [100, 'Salary must be at most 100 characters'],
    },
    status: {
      type: String,
      enum: STATUSES,
      default: 'wishlist',
      required: true,
    },
    appliedDate: {
      type: Date,
    },
    followUpDate: {
      type: Date,
    },
    notes: {
      type: String,
      trim: true,
      maxlength: [2000, 'Notes must be at most 2000 characters'],
    },
    statusHistory: {
      type: [statusHistoryEntrySchema],
      default: [],
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret: Record<string, unknown>) {
        ret.id = String(ret._id);
        if (ret.user !== undefined) {
          ret.user = String(ret.user);
        }
        delete ret._id;
        delete ret.__v;
        return ret;
      },
    },
  },
);

applicationSchema.index({ user: 1, status: 1, updatedAt: -1 });

applicationSchema.pre('save', async function () {
  if (this.isNew) {
    if (this.status === 'applied' && !this.appliedDate) {
      this.appliedDate = new Date();
    }
    if (this.statusHistory.length === 0) {
      this.statusHistory.push({
        status: this.status,
        changedAt: new Date(),
      });
    }
    return;
  }

  if (this.isModified('status')) {
    if (this.status === 'applied' && !this.appliedDate) {
      this.appliedDate = new Date();
    }
    this.statusHistory.push({
      status: this.status,
      changedAt: new Date(),
    });
  }
});

export const Application = mongoose.model<IApplication, ApplicationModel>(
  'Application',
  applicationSchema,
);

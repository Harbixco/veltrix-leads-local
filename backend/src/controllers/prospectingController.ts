import { Request, Response } from 'express';
import { MorningProspectingService } from '../services/morningProspectingService.js';
import { AuthenticatedRequest } from '../middlewares/authMiddleware.js';

export const getProspectingStatus = async (_req: Request, res: Response): Promise<void> => {
  try {
    const status = await MorningProspectingService.getStatus();
    res.status(200).json({
      success: true,
      data: status,
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve prospecting status',
      error: error.message,
    });
  }
};

export const triggerMorningProspecting = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { targetIndex } = req.body;
    const result = await MorningProspectingService.runMorningProspectingBatch(
      typeof targetIndex === 'number' ? targetIndex : undefined
    );

    res.status(200).json({
      success: result.success,
      message: result.message,
      data: result,
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: 'Failed to run morning prospecting batch',
      error: error.message,
    });
  }
};


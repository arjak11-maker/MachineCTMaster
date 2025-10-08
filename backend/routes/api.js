const express = require('express');
const router = express.Router();
const db = require('../config/database');

// GET /api/records - Get all cycle time records
router.get('/records', async (req, res) => {
    try {
        const query = `
            SELECT [id],
                   [Part_Number],
                   [Part_Family],
                   [Machine_Number],
                   [Cell],
                   [Division],
                   [Cycle_Time],
                   [Record_Date_UTC],
                   [Last_Updated_UTC]
            FROM [PMDA-Litmus].[dbo].[Cycle_Time_Rec]
            ORDER BY id DESC
        `;
        
        const result = await db.query(query);
        
        // Transform the result to match frontend expectations
        const records = result.recordset.map(record => ({
            id: record.id,
            partNumber: record.Part_Number,
            partFamily: record.Part_Family,
            machineNumber: record.Machine_Number,
            cell: record.Cell,
            division: record.Division,
            cycleTime: record.Cycle_Time,
            recordDate: record.Record_Date_UTC,
            lastUpdated: record.Last_Updated_UTC
        }));

        res.json(records);
    } catch (error) {
        console.error('Error fetching records:', error);
        res.status(500).json({ 
            error: 'Failed to fetch records',
            message: error.message 
        });
    }
});

// POST /api/records - Create a new cycle time record
router.post('/records', async (req, res) => {
    try {
        const {partNumber, partFamily, machineNumber, cell, division, cycleTime} = req.body;

        // Validate required fields
        if (!partNumber || !partFamily || !machineNumber || !cell || !division || !cycleTime) {
            return res.status(400).json({
                error: 'Missing required fields',
                required: ['partNumber', 'partFamily', 'machineNumber', 'cell', 'division', 'cycleTime']
            });
        }

        const query = `
            INSERT INTO [PMDA-Litmus].[dbo].[Cycle_Time_Rec] 
            ([Part_Number], [Part_Family], [Machine_Number], [Cell], [Division], [Cycle_Time], [Record_Date_UTC], [Last_Updated_UTC])
            VALUES (@partNumber, @partFamily, @machineNumber, @cell, @division, @cycleTime, GETUTCDATE(), GETUTCDATE());
            
            SELECT SCOPE_IDENTITY() AS id;
        `;

        const result = await db.query(query, {
            partNumber,
            partFamily,
            machineNumber,
            cell,
            division,
            cycleTime: parseFloat(cycleTime)
        });

        const newId = result.recordset[0].id;
        
        // Get the newly created record
        const selectQuery = `
            SELECT [id],
                   [Part_Number],
                   [Part_Family],
                   [Machine_Number],
                   [Cell],
                   [Division],
                   [Cycle_Time],
                   [Record_Date_UTC],
                   [Last_Updated_UTC]
            FROM [PMDA-Litmus].[dbo].[Cycle_Time_Rec]
            WHERE [id] = @id
        `;

        const newRecord = await db.query(selectQuery, { id: newId });
        const record = newRecord.recordset[0];

        const responseRecord = {
            id: record.id,
            partNumber: record.Part_Number,
            partFamily: record.Part_Family,
            machineNumber: record.Machine_Number,
            cell: record.Cell,
            division: record.Division,
            cycleTime: record.Cycle_Time,
            recordDate: record.Record_Date_UTC,
            lastUpdated: record.Last_Updated_UTC
        };

        res.status(201).json({
            message: 'Record created successfully',
            record: responseRecord
        });

    } catch (error) {
        console.error('Error creating record:', error);
        res.status(500).json({
            error: 'Failed to create record',
            message: error.message
        });
    }
});

// PUT /api/records/:id - Update a cycle time record
router.put('/records/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const {
            partNumber,
            partFamily,
            machineNumber,
            cell,
            division,
            cycleTime
        } = req.body;

        // Validate required fields
        if (!partNumber || !partFamily || !machineNumber || !cell || !division || !cycleTime) {
            return res.status(400).json({
                error: 'Missing required fields',
                required: ['partNumber', 'partFamily', 'machineNumber', 'cell', 'division', 'cycleTime']
            });
        }

        // Check if record exists
        const checkQuery = `
            SELECT COUNT(*) as count 
            FROM [PMDA-Litmus].[dbo].[Cycle_Time_Rec] 
            WHERE [id] = @id
        `;
        const checkResult = await db.query(checkQuery, { id });

        if (checkResult.recordset[0].count === 0) {
            return res.status(404).json({
                error: 'Record not found',
                id: id
            });
        }

        // Update the record
        const updateQuery = `
            UPDATE [PMDA-Litmus].[dbo].[Cycle_Time_Rec]
            SET [Part_Number] = @partNumber,
                [Part_Family] = @partFamily,
                [Machine_Number] = @machineNumber,
                [Cell] = @cell,
                [Division] = @division,
                [Cycle_Time] = @cycleTime,
                [Last_Updated_UTC] = GETUTCDATE()
            WHERE [id] = @id
        `;

        await db.query(updateQuery, {
            id,
            partNumber,
            partFamily,
            machineNumber,
            cell,
            division,
            cycleTime: parseFloat(cycleTime)
        });

        // Get the updated record
        const selectQuery = `
            SELECT [id],
                   [Part_Number],
                   [Part_Family],
                   [Machine_Number],
                   [Cell],
                   [Division],
                   [Cycle_Time],
                   [Record_Date_UTC],
                   [Last_Updated_UTC]
            FROM [PMDA-Litmus].[dbo].[Cycle_Time_Rec]
            WHERE [id] = @id
            ORDER BY id desc
        `;

        const updatedRecord = await db.query(selectQuery, { id });
        const record = updatedRecord.recordset[0];

        const responseRecord = {
            id: record.id,
            partNumber: record.Part_Number,
            partFamily: record.Part_Family,
            machineNumber: record.Machine_Number,
            cell: record.Cell,
            division: record.Division,
            cycleTime: record.Cycle_Time,
            recordDate: record.Record_Date_UTC,
            lastUpdated: record.Last_Updated_UTC
        };

        res.json({
            message: 'Record updated successfully',
            record: responseRecord
        });

    } catch (error) {
        console.error('Error updating record:', error);
        res.status(500).json({
            error: 'Failed to update record',
            message: error.message
        });
    }
});

// DELETE /api/records/:id - Delete a cycle time record (optional)
router.delete('/records/:id', async (req, res) => {
    try {
        const { id } = req.params;

        // Check if record exists
        const checkQuery = `
            SELECT COUNT(*) as count 
            FROM [PMDA-Litmus].[dbo].[Cycle_Time_Rec] 
            WHERE [id] = @id
        `;
        const checkResult = await db.query(checkQuery, { id });

        if (checkResult.recordset[0].count === 0) {
            return res.status(404).json({
                error: 'Record not found',
                id: id
            });
        }

        // Delete the record
        const deleteQuery = `
            DELETE FROM [PMDA-Litmus].[dbo].[Cycle_Time_Rec]
            WHERE [id] = @id
        `;

        await db.query(deleteQuery, { id });

        res.json({
            message: 'Record deleted successfully',
            id: id
        });

    } catch (error) {
        console.error('Error deleting record:', error);
        res.status(500).json({
            error: 'Failed to delete record',
            message: error.message
        });
    }
});

// GET /api/health - Health check endpoint
router.get('/health', (req, res) => {
    res.json({
        status: 'OK',
        timestamp: new Date().toISOString(),
        service: 'PMDA Machine Cycle Time API'
    });
});

// GET /api/parts - return list of parts for dropdown
router.get('/parts', async (req, res) => {
  try {
    const query = `
      SELECT DISTINCT [part_number], [part_name]
      FROM [PMDA-Litmus].[dbo].[pmda_parts]
      ORDER BY [part_number]
    `;
    const result = await db.query(query);
    res.json(result.recordset);
  } catch (error) {
    console.error('Error fetching parts:', error);
    res.status(500).json({ error: 'Failed to fetch parts' });
  }
});

module.exports = router;
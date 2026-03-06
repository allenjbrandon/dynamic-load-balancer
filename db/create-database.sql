IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'AlgorithmConfiguration')
BEGIN
    CREATE TABLE AlgorithmConfiguration (
        Id UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
        Name VARCHAR(50) NOT NULL,
        Datetime DATETIME NOT NULL DEFAULT GETDATE()
    );
END

IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'TransactionHistory')
BEGIN
    CREATE TABLE TransactionHistory (
        Id UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
        AlgorithmId UNIQUEIDENTIFIER NOT NULL,
        RequestGroupId UNIQUEIDENTIFIER NOT NULL,
        ServerProcessed VARCHAR(50) NOT NULL,
        Datetime DATETIME NOT NULL DEFAULT GETDATE(),
        RequestOrder INT NOT NULL,
        IsSynchronous BIT NOT NULL DEFAULT 0,
        FOREIGN KEY (AlgorithmId) REFERENCES AlgorithmConfiguration(Id)
    );
END

GO

CREATE   VIEW dbo.PerformanceResultsView
AS
WITH RequestGroupStats AS (
    -- Calculate duration and count for each request group
    SELECT 
        th.RequestGroupId,
        th.IsSynchronous,
        ac.Name AS AlgorithmName,
        COUNT(*) AS RequestCount,
        DATEDIFF(MILLISECOND, MIN(th.Datetime), MAX(th.Datetime)) AS DurationMs
    FROM dbo.TransactionHistory th
    INNER JOIN dbo.AlgorithmConfiguration ac ON th.AlgorithmId = ac.Id
    GROUP BY th.RequestGroupId, th.IsSynchronous, ac.Name
)
SELECT 
    AlgorithmName,
    IsSynchronous,
    AVG(CAST(DurationMs AS FLOAT) / RequestCount * 100) AS AvgMsPer100Requests,
    COUNT(*) AS SampleCount
FROM RequestGroupStats
WHERE RequestCount > 1
GROUP BY AlgorithmName, IsSynchronous;
GO
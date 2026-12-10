namespace Athar.Api.Common;

/// <summary>
/// Absolute paths for the two things the app writes at runtime: the SQLite file and the
/// uploaded photos. Both default to the folder the site is published to (the content root),
/// which is what a persistent hosting disk keeps between restarts, and both can be moved
/// with configuration (<c>Storage:DataDirectory</c>, <c>Storage:UploadsPath</c>) or the
/// matching environment variables (<c>Storage__DataDirectory</c>, <c>Storage__UploadsPath</c>).
/// </summary>
public class StoragePaths
{
    public StoragePaths(string dataDirectory, string uploadsDirectory, string databaseFile)
    {
        DataDirectory = dataDirectory;
        UploadsDirectory = uploadsDirectory;
        DatabaseFile = databaseFile;
    }

    /// <summary>Folder that holds the SQLite file.</summary>
    public string DataDirectory { get; }

    /// <summary>Folder that holds the uploaded photos. Served at <c>/api/photos/{name}</c>.</summary>
    public string UploadsDirectory { get; }

    /// <summary>Absolute path of the SQLite file.</summary>
    public string DatabaseFile { get; }
}

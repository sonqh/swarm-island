// Implements: REQ-MEET-005
// Implements: REQ-UI-007
import Foundation

/// The only way from a personal text to the screen. In Private mode each one has a general text.
public enum PrivateText {
    public static func title(of meeting: Meeting, isPrivate: Bool) -> String {
        isPrivate ? "Meeting" : meeting.title
    }

    /// Nil hides the line.
    public static func place(of meeting: Meeting, isPrivate: Bool) -> String? {
        isPrivate ? nil : meeting.place
    }

    /// The name, or only the kind of the file.
    public static func name(of file: ShelfItem, isPrivate: Bool) -> String {
        guard isPrivate else { return file.name }
        return file.kindLabel == "Folder" ? file.kindLabel : "\(file.kindLabel) file"
    }
}

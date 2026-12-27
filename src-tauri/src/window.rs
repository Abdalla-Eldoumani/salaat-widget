use tauri::{PhysicalPosition, Runtime, WebviewWindow};

/// What it takes to show the widget. A test puts something in the place of the real window.
pub trait Show {
    /// Where the window was, on the systems that forget it.
    fn last_place(&self) -> Option<PhysicalPosition<i32>>;
    fn put(&self, place: PhysicalPosition<i32>);
    fn show(&self);
}

impl<R: Runtime> Show for WebviewWindow<R> {
    fn last_place(&self) -> Option<PhysicalPosition<i32>> {
        if cfg!(target_os = "linux") {
            self.outer_position().ok()
        } else {
            None
        }
    }

    fn put(&self, place: PhysicalPosition<i32>) {
        let _ = self.set_position(place);
    }

    fn show(&self) {
        let _ = WebviewWindow::show(self);
    }
}

/// Show the widget where it was. GTK drops a window's place when it is hidden, and a window manager
/// then puts it wherever there is room. The widget would take that for a drag and leave its edge.
pub fn show_in_place(window: &impl Show) {
    if let Some(place) = window.last_place() {
        window.put(place);
    }
    window.show();
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::cell::Cell;

    /// A hidden window under a Linux window manager: shown without a place, it lands in the middle.
    struct Hidden {
        last: PhysicalPosition<i32>,
        told: Cell<Option<PhysicalPosition<i32>>>,
        shown_at: Cell<Option<PhysicalPosition<i32>>>,
    }

    const MIDDLE: PhysicalPosition<i32> = PhysicalPosition { x: 840, y: 400 };

    impl Show for Hidden {
        fn last_place(&self) -> Option<PhysicalPosition<i32>> {
            Some(self.last)
        }
        fn put(&self, place: PhysicalPosition<i32>) {
            self.told.set(Some(place));
        }
        fn show(&self) {
            self.shown_at.set(Some(self.told.get().unwrap_or(MIDDLE)));
        }
    }

    #[test]
    fn a_hidden_widget_comes_back_where_it_was() {
        for last in [(640, 0), (1720, 330), (0, 330), (640, 1020), (300, 200)] {
            let window = Hidden {
                last: last.into(),
                told: Cell::new(None),
                shown_at: Cell::new(None),
            };
            show_in_place(&window);
            assert_eq!(window.shown_at.get(), Some(last.into()));
        }
    }
}

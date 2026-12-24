//! The heavy sums of the diagram editor, for the browser as WebAssembly. It knows nothing of diagrams: numbers come in,
//! numbers go out, through one buffer that JavaScript writes to and reads from (`src/engine/engine.ts`).
//!
//! A new sum is a module of its own and one exported function here, with the buffer as its only way in and out.

mod around;
mod crowd;
mod grid;
mod heap;
mod input;
mod organic;

use std::cell::RefCell;

/// Kept from one call to the next, so that nothing is asked of the memory for each line.
#[derive(Default)]
struct Memory {
    buffer: Vec<f64>,
    around: around::Search,
    crowd: crowd::Crowd,
}

thread_local! {
    static MEMORY: RefCell<Memory> = RefCell::default();
}

/// Makes room for so many numbers and says where they are. The place may be another one after every call.
#[unsafe(no_mangle)]
pub extern "C" fn room(numbers: usize) -> *mut f64 {
    MEMORY.with_borrow_mut(|memory| {
        if memory.buffer.len() < numbers {
            memory.buffer.resize(numbers, 0.0);
        }
        memory.buffer.as_mut_ptr()
    })
}

/// Writes the points for JavaScript, and says how many there are.
fn write(buffer: &mut Vec<f64>, points: &[input::Point]) -> usize {
    if buffer.len() < points.len() * 2 {
        buffer.resize(points.len() * 2, 0.0);
    }
    for (place, point) in buffer.as_chunks_mut().0.iter_mut().zip(points) {
        *place = [point.x, point.y];
    }
    points.len()
}

/// The way of a line around walls: reads its ends and the walls, writes the points, and returns how many there are.
/// None when there is no way, or the numbers say nothing.
#[unsafe(no_mangle)]
pub extern "C" fn around() -> usize {
    MEMORY.with_borrow_mut(|Memory { buffer, around, .. }| {
        let points = input::read(buffer).and_then(|asked| around.way(&asked));
        points.map_or(0, |points| write(buffer, &points))
    })
}

/// Lets things that are joined pull each other and all push each other: reads their places and what joins them, and
/// writes the places where they are at rest.
#[unsafe(no_mangle)]
pub extern "C" fn organic() -> usize {
    MEMORY.with_borrow_mut(|Memory { buffer, crowd, .. }| {
        let Some(mut joined) = input::read_joined(buffer) else {
            return 0;
        };
        organic::settle(&mut joined, crowd);
        write(buffer, &joined.places)
    })
}

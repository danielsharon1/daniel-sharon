"""judge_style.py <tag> [...]: judge.py on styletest.py's songs, with the Hebrew psy song judged against real psytrance."""
import sys

sys.path.insert(0, "D:/vf-build/eval")
import hesongs  # noqa: E402,F401  (the Hebrew songs, for their lyrics)
import judge  # noqa: E402

judge.REF_OF["he-psy"] = "psytrance"
judge.main(sys.argv[1:])

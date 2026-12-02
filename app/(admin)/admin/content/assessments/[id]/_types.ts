export type AssessmentDifficulty = 'Easy' | 'Medium' | 'Hard';
export type AssessmentLanguage = 'cpp' | 'python' | 'java';

export interface TestCase {
  input: string;
  expectedOutput: string;
  isHidden: boolean;
  explanation?: string;
}

export interface AssessmentProblemForm {
  id: string;
  title: string;
  description: string;
  difficulty: AssessmentDifficulty;
  score: number;
  patternTag: string;
  starterCode: {
    cpp: string;
    python: string;
    java: string;
  };
  testCases: TestCase[];
}

export interface AssessmentFormData {
  title: string;
  slug: string;
  company: string;
  role: string;
  description: string;
  durationMinutes: number;
  passingScore: number;
  isProOnly: boolean;
  difficulty: AssessmentDifficulty;
  companyInstructions: string[];
  problems: AssessmentProblemForm[];
}

export interface ExistingAssessmentResponse {
  assessment?: Partial<AssessmentFormData>;
}

export const DEFAULT_STARTER_CPP = `#include <iostream>
#include <vector>
#include <string>
#include <algorithm>

using namespace std;

class Solution {
public:
    // Write your algorithmic solution here
};
`;

export const DEFAULT_STARTER_PY = `class Solution:
    def solve(self, *args):
        # Write your algorithmic solution here
        pass
`;

export const DEFAULT_STARTER_JAVA = `import java.util.*;
import java.io.*;

class Solution {
    // Write your algorithmic solution here
}
`;

export const CP_STARTER_TEMPLATES = {
  cpp: `#include <bits/stdc++.h>
using namespace std;

void solve() {
    // Fast I/O: read from standard input (cin)
    int n;
    if (!(cin >> n)) return;
    vector<int> a(n);
    for (int i = 0; i < n; i++) cin >> a[i];

    // Compute answer and write to standard output (cout)
    long long sum = 0;
    for (int x : a) sum += x;
    cout << sum << "\\n";
}

int main() {
    ios_base::sync_with_stdio(false);
    cin.tie(NULL);
    solve();
    return 0;
}`,
  python: `import sys

def solve():
    # Fast I/O: read all tokens from standard input (stdin)
    input_data = sys.stdin.read().split()
    if not input_data:
        return
    n = int(input_data[0])
    nums = [int(x) for x in input_data[1:n+1]]

    # Compute and print standard output (stdout)
    print(sum(nums))

if __name__ == '__main__':
    solve()`,
  java: `import java.io.*;
import java.util.*;

public class Solution {
    public static void main(String[] args) throws Exception {
        // Fast I/O with BufferedReader
        BufferedReader br = new BufferedReader(new InputStreamReader(System.in));
        String line = br.readLine();
        if (line == null || line.trim().isEmpty()) return;
        int n = Integer.parseInt(line.trim());

        String[] parts = br.readLine().trim().split("\\\\s+");
        long sum = 0;
        for (int i = 0; i < n; i++) {
            sum += Long.parseLong(parts[i]);
        }
        System.out.println(sum);
    }
}`,
};

export const DEFAULT_ASSESSMENT_FORM: AssessmentFormData = {
  title: '',
  slug: '',
  company: '',
  role: '',
  description: '',
  durationMinutes: 60,
  passingScore: 70,
  isProOnly: true,
  difficulty: 'Medium',
  companyInstructions: [
    'Timed assessment emulating real enterprise interview standards.',
    'Hidden test cases verify edge cases, large bounds, and optimal time complexity.',
    'Code execution runs inside isolated Linux sandbox containers.',
  ],
  problems: [
    {
      id: 'problem-1',
      title: 'Initial Problem Title',
      description:
        'Provide detailed problem description, input/output formats, and constraints here.',
      difficulty: 'Medium',
      score: 50,
      patternTag: 'sliding-window',
      starterCode: {
        cpp: DEFAULT_STARTER_CPP,
        python: DEFAULT_STARTER_PY,
        java: DEFAULT_STARTER_JAVA,
      },
      testCases: [
        {
          input: '5\n1 2 3 4 5',
          expectedOutput: '15',
          isHidden: false,
          explanation: 'Sample visible testcase',
        },
        {
          input: '3\n10 20 30',
          expectedOutput: '60',
          isHidden: true,
          explanation: 'Hidden boundary testcase',
        },
      ],
    },
  ],
};
